// ==UserScript==
// @name         Payback Coupons Aktivator (Button)
// @namespace    https://github.com/HaveYouTriedDuckTape/payback-coupon-activator
// @version      4.0
// @description  Aktiviert alle offenen Payback-Coupons per Button-Klick mit adaptiver Drosselung
// @author       HaveYouTriedDuckTape
// @license      MIT
// @homepageURL  https://github.com/HaveYouTriedDuckTape/payback-coupon-activator
// @supportURL   https://github.com/HaveYouTriedDuckTape/payback-coupon-activator/issues
// @updateURL    https://raw.githubusercontent.com/HaveYouTriedDuckTape/payback-coupon-activator/main/payback-coupon-activator.user.js
// @downloadURL  https://raw.githubusercontent.com/HaveYouTriedDuckTape/payback-coupon-activator/main/payback-coupon-activator.user.js
// @match        https://www.payback.de/coupons*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    const BTN_ID = 'pb-coupon-activator-btn';
    if (document.getElementById(BTN_ID)) return;

    const BASE_SELECTOR = 'button[data-testid^="coupon-button-"][data-testid$="-not_activated"]';
    const CLICKABLE_SELECTOR = `${BASE_SELECTOR}:not(:disabled):not([aria-disabled="true"])`;
    const ERROR_TEXT = 'Dieser Service steht derzeit leider nicht zur Verfügung';

    const CLICK_DELAY_MS = 100;       // Basisabstand bei normaler Antwortzeit
    const MAX_IN_FLIGHT = 5;          // Max. gleichzeitige unbestätigte Klicks (Backpressure)
    const IN_FLIGHT_TIMEOUT_MS = 2000;
    const MAX_RETRIES = 2;
    const SETTLE_TIMEOUT_MS = 1500;

    let running = false;
    let abortCtrl = null;
    let statusHold = false;
    let lastCount = -1;
    let refreshTimer = null;
    let resetTimer = null;

    const sleep = (ms, signal) => new Promise((resolve) => {
        if (signal?.aborted) return resolve();
        const onAbort = () => {
            clearTimeout(timer);
            resolve();
        };
        const timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        signal?.addEventListener('abort', onAbort, { once: true });
    });

    // Prüft auch übergeordnete display:none-Container (z. B. OneTrust .ot-hide)
    const isVisible = (el) =>
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility !== 'hidden' &&
        !el.closest('[hidden], [aria-hidden="true"]');

    const hasErrorDialog = () =>
        [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].some(
            (el) => el.textContent?.includes(ERROR_TEXT) && isVisible(el)
        );

    const getClickableButtons = () =>
        [...document.querySelectorAll(CLICKABLE_SELECTOR)].filter(
            (el) => el.dataset.testid && !el.closest('[hidden], [aria-hidden="true"]')
        );

    const getRemainingIds = () =>
        new Set([...document.querySelectorAll(BASE_SELECTOR)].map((el) => el.dataset.testid).filter(Boolean));

    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.style.cssText =
        'position:fixed;bottom:20px;right:20px;z-index:99999;margin:0;padding:12px 18px;' +
        'box-sizing:border-box;border:none;border-radius:999px;background:#0046aa;color:#fff;' +
        'font:700 14px/1.2 sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.28);' +
        'cursor:pointer;transition:background .15s ease,filter .15s ease;';

    btn.addEventListener('mouseenter', () => { if (!btn.disabled) btn.style.filter = 'brightness(1.1)'; });
    btn.addEventListener('mouseleave', () => { btn.style.filter = ''; });

    const setBtn = (text, bg = '#0046aa', disabled = false) => {
        btn.textContent = text;
        btn.style.background = bg;
        btn.disabled = disabled;
        btn.style.cursor = disabled ? 'default' : 'pointer';
        btn.style.opacity = disabled ? '0.85' : '1';
    };

    const refreshButton = (force = false) => {
        if (running) return;
        if (!btn.isConnected && document.body) document.body.appendChild(btn);
        const count = getClickableButtons().length;
        if (!force && count === lastCount) return;
        lastCount = count;
        if (count > 0) {
            setBtn(`Alle Coupons aktivieren (${count})`, '#0046aa', false);
        } else {
            setBtn('Keine offenen Coupons', '#5f6368', true);
        }
    };

    const scheduleRefresh = () => {
        if (running || statusHold) return;
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => refreshButton(), 250);
    };

    async function waitForSettle(clickedIds, signal, timeoutMs = SETTLE_TIMEOUT_MS) {
        const deadline = Date.now() + timeoutMs;
        while (!signal.aborted && Date.now() < deadline) {
            const remaining = getRemainingIds();
            if ([...clickedIds].every((id) => !remaining.has(id))) return remaining;
            await sleep(100, signal);
        }
        return getRemainingIds();
    }

    async function activateAll() {
        if (running) return;
        running = true;
        statusHold = false;
        clearTimeout(resetTimer);
        clearTimeout(refreshTimer);

        abortCtrl = new AbortController();
        const { signal } = abortCtrl;

        const attempts = new Map();
        const inFlight = new Map();
        const clickedIds = new Set();
        let lastPass = 0;
        let stoppedByError = false;

        const pruneInFlight = () => {
            if (inFlight.size === 0) return;
            const now = Date.now();
            const remaining = getRemainingIds();
            for (const [id, ts] of inFlight) {
                if (!remaining.has(id) || now - ts > IN_FLIGHT_TIMEOUT_MS) {
                    inFlight.delete(id);
                }
            }
        };

        try {
            while (!signal.aborted) {
                if (hasErrorDialog()) {
                    stoppedByError = true;
                    break;
                }

                pruneInFlight();
                if (inFlight.size >= MAX_IN_FLIGHT) {
                    await sleep(100, signal);
                    continue;
                }

                const pending = getClickableButtons().filter(
                    (el) => (attempts.get(el.dataset.testid) ?? 0) < MAX_RETRIES
                );
                if (pending.length === 0) break;

                let minAttempts = Infinity;
                for (const el of pending) {
                    const count = attempts.get(el.dataset.testid) ?? 0;
                    if (count < minAttempts) minAttempts = count;
                }

                if (minAttempts > lastPass) {
                    lastPass = minAttempts;
                    await waitForSettle(clickedIds, signal, 1200);
                    continue;
                }
                lastPass = minAttempts;

                const batch = pending.filter((el) => (attempts.get(el.dataset.testid) ?? 0) === minAttempts);
                const target = batch[0];
                if (!target.isConnected) continue;

                const id = target.dataset.testid;
                attempts.set(id, minAttempts + 1);
                inFlight.set(id, Date.now());
                clickedIds.add(id);

                try {
                    target.click();
                } catch (err) {
                    inFlight.delete(id);
                    console.warn('[Payback Aktivator] Klick fehlgeschlagen:', id, err);
                }

                const label = minAttempts > 0
                    ? `Stoppen – Versuch ${minAttempts + 1} (${batch.length - 1} offen)`
                    : `Stoppen (${clickedIds.size} geklickt, ${batch.length - 1} offen)`;
                setBtn(label, '#c62828', false);

                await sleep(CLICK_DELAY_MS, signal);
            }

            if (clickedIds.size === 0) return;

            const remaining = signal.aborted
                ? getRemainingIds()
                : await waitForSettle(clickedIds, signal, SETTLE_TIMEOUT_MS);

            let activated = 0;
            for (const id of clickedIds) {
                if (!remaining.has(id)) activated++;
            }

            if (stoppedByError) {
                setBtn(`Fehler erkannt (${activated} aktiviert)`, '#b71c1c', false);
            } else if (signal.aborted) {
                setBtn(`Gestoppt (${activated} aktiviert)`, '#ef6c00', false);
            } else {
                const failed = clickedIds.size - activated;
                const msg = failed > 0
                    ? `Fertig: ${activated} aktiviert, ${failed} offen`
                    : `Fertig: Alle ${activated} aktiviert`;
                setBtn(msg, failed > 0 ? '#ef6c00' : '#2e7d32', false);
            }

            statusHold = true;
            resetTimer = setTimeout(() => {
                statusHold = false;
                refreshButton(true);
            }, 4000);
        } finally {
            running = false;
            abortCtrl = null;
            if (!statusHold) refreshButton(true);
        }
    }

    btn.addEventListener('click', () => {
        if (running) {
            setBtn('Wird gestoppt...', '#ef6c00', true);
            abortCtrl?.abort();
        } else {
            activateAll();
        }
    });

    const observer = new MutationObserver((mutations) => {
        if (running || statusHold) return;
        for (const m of mutations) {
            if (m.target !== btn && !btn.contains(m.target)) {
                scheduleRefresh();
                break;
            }
        }
    });

    const init = () => {
        if (!document.body) return;
        document.body.appendChild(btn);
        refreshButton(true);
        observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
