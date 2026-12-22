# PAYBACK Coupon Activator

Ein leichtgewichtiges Browser-UserScript (Tampermonkey / Violentmonkey), mit dem sich alle noch nicht aktivierten eCoupons auf [payback.de/coupons](https://www.payback.de/coupons) bequem über einen einzigen Button aktivieren lassen.

## Funktionen

* **Manueller Start per Button:** Kein ungewollter Autostart – unten rechts erscheint ein schwebender Button mit Live-Zähler der offenen Coupons.
* **Sofortiges Stoppen:** Ein zweiter Klick während des Durchlaufs bricht die Aktivierung unverzüglich ab (`AbortController`).
* **Schnell & serverschonend:** Aktiviert Coupons zügig mit adaptiver Drosselung (max. 5 gleichzeitige offene Anfragen) und automatischem Wiederholungsversuch für liegengebliebene Coupons.
* **Fehlererkennung:** Erkennt sichtbare PAYBACK-Fehlerdialoge und pausiert automatisch, um Server-Limits zu vermeiden.
* **Präzise Auswahl:** Klickt ausschließlich aktivierbare Coupons (`Jetzt aktivieren`) und ignoriert bereits aktivierte Coupons sowie reine Hinweis- oder App-Coupons.
* **Keine Abhängigkeiten:** Reines JavaScript ohne externe Bibliotheken oder Berechtigungen (`@grant none`).

## Voraussetzungen

Eine UserScript-Erweiterung für deinen Browser, z. B.:

* [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Firefox, Edge, Safari, Opera)
* [Violentmonkey](https://violentmonkey.github.io/) (Chrome, Firefox, Edge)

## Installation

### Option 1: Direktinstallation (empfohlen)

1. Stelle sicher, dass Tampermonkey oder Violentmonkey installiert ist.
2. Öffne die Raw-Datei des Skripts:  
   **[Skript installieren (`payback-coupon-activator.user.js`)](https://raw.githubusercontent.com/HaveYouTriedDuckTape/payback-coupon-activator/main/payback-coupon-activator.user.js)**
3. Bestätige die Installation in der UserScript-Erweiterung. Updates werden anschließend automatisch über GitHub bezogen.

### Option 2: Manuelle Installation

1. Öffne das Dashboard deiner UserScript-Erweiterung und erstelle ein neues Skript.
2. Kopiere den gesamten Inhalt aus [`payback-coupon-activator.user.js`](https://github.com/HaveYouTriedDuckTape/payback-coupon-activator/blob/main/payback-coupon-activator.user.js) in den Editor.
3. Speichere das Skript (`Strg + S` bzw. `Cmd + S`).

## Nutzung

1. Melde dich bei [payback.de](https://www.payback.de/) an und öffne die [Coupon-Übersicht](https://www.payback.de/coupons).
2. Unten rechts erscheint der blaue Button **`Alle Coupons aktivieren (X)`**.
3. Klicke auf den Button, um alle aktuell angezeigten, offenen Coupons zu aktivieren.
   * Optional kannst du vorher den Partner-Filter auf der Seite nutzen, um nur bestimmte Coupons zu aktivieren.
   * Während der Aktivierung zeigt der rote Button den Fortschritt an und dient gleichzeitig zum **Stoppen**.
4. Nach Abschluss erscheint für 4 Sekunden das Ergebnis (z. B. `Fertig: Alle 42 aktiviert`).

## Konfiguration

Falls die Aktivierung bei sehr vielen Coupons zu Fehlermeldungen führt, lassen sich im oberen Bereich des Skripts folgende Konstanten anpassen:

| Konstante | Standard | Beschreibung |
| :--- | :--- | :--- |
| `CLICK_DELAY_MS` | `100` | Mindestpause zwischen zwei Klicks in Millisekunden |
| `MAX_IN_FLIGHT` | `5` | Maximale Anzahl gleichzeitiger, noch nicht bestätigter Aktivierungen |
| `MAX_RETRIES` | `2` | Maximale Versuche pro Coupon |
| `SETTLE_TIMEOUT_MS` | `1500` | Maximale Wartezeit für die abschließende Erfolgskontrolle in Millisekunden |

## Probleme melden

Sollte PAYBACK den Seitenaufbau ändern oder ein Fehler auftreten, eröffne gerne ein [Issue](https://github.com/HaveYouTriedDuckTape/payback-coupon-activator/issues).

## Haftungsausschluss

Dies ist ein inoffizielles Open-Source-Projekt und steht in keiner Verbindung zur PAYBACK GmbH. Die Nutzung erfolgt auf eigene Verantwortung. Da das Skript mit der Web-Oberfläche von `payback.de` interagiert, können zukünftige Änderungen am Seitenaufbau Anpassungen am Skript erforderlich machen.

## Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).

---

## ☕ Support

Wenn dir dieser Leitfaden Zeit gespart hat, freue ich mich über eine freiwillige Unterstützung:

[![Ko-fi](https://img.shields.io/badge/Support_auf_Ko--fi-F16061?style=flat-square&logo=kofi&logoColor=ffffff)](https://ko-fi.com/haveyoutriedducktape)

