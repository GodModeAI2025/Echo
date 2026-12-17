# Echo 3 – Prüfprotokoll

Stand 17. Dezember 2026 · SHA-256 der geprüften `index.html` ist `79be2af9cfd41610af82c36d2e3662096be8d12cf767c7532791cd074f126c1d`.

## Ergebnisse

| Prüflauf | Ergebnis |
| --- | --- |
| [Fragetypen](tests/echo.test.cjs) | 9 von 9 bestanden. Grenzwerte, Bewertung, Sonderformate, verschachtelte Felder, entfernte Lösungen und Medienvalidierung. |
| [Fragerunde](tests/qa.test.cjs) | 4 von 4 bestanden. Wiederholte Zusammenführung, überlappende Unterstützungen, Antworten, Kommentarstatus, private Hauptfrage, ausgeschlossene gelöschte Fragen, Sortierung und lokale Vorschläge. |
| [Server](tests/server.test.mjs) | 2 von 2 bestanden. Mitgliederrechte, Entzug, isolierte Plan- und Umfragedaten, unzulässige Antworten, Korrektur, Schließen, Löschen und Zugang mit simulierten Proxy-Headern. |
| [Echo 3 in Chromium](tests/echo3.cjs) | Vier Gäste, Host, gesonderte Bühne und Mitmoderation. Falscher Code und falscher Moderationslink, direkter und geprüfter Eingang, Wortfilter, Name, Kommentar, Gemeinsamkeiten, Wiederbeitritt, Widerruf, Top 5/10, Rollen, Raumliste und Exportauswahl bestanden. |
| [Dauerhafte Umfrage](tests/hosted.cjs) | Lokaler Node-Server mit SQLite im Arbeitsspeicher. Plan speichern, veröffentlichen, Arbeitstab schließen, von einer weiteren Seite aus antworten, Antworten ansehen, Vorabfragen übernehmen, Erhebung schließen und erneuten Abruf ablehnen. |
| [Formatprüfung](tests/browser.cjs) | Alle 23 Formate und 65 Kombinationen aus Format und Darstellung in Chromium durchlaufen. Testet auch Vorlagenwechsel, Änderungen, Bühne, Quiz, Wiederverbindung, ältere Entwürfe und Export ohne Text- bzw. Formularübernahme. |
| [Vier Szenarien aus Echo 2](tests/echo_e2e.py) | In Chromium bestanden. Verschiedene Fragearten, reine Fragerunde, eigenes Tempo und Quiz-Timer. QR-Codes maschinell dekodiert. |
| [Integrationsoberflächen](tests/bridges.cjs) | In Chromium mit lokalen Testantworten für Teams, PowerPoint, Webex, Zoom und Sheets bestanden. Keine echte Anmeldung oder Übermittlung. Die fünf externen Skriptadressen antworteten beim separaten Headerabruf mit HTTP 200. |
| Zusätzliche Kontrollen | Eine erzeugte XLSX-Datei mit openpyxl gelesen und kontrolliert. 22 Spalten, ein Stimmenwert nach Rücknahme, zurückgehaltener Text nicht enthalten. QR-PNG mit zxing-cpp dekodiert. Teams-ZIP und PowerPoint-XML strukturell geprüft. Offline-Anleitung bei 320, 375, 768 und 1.280 Pixeln mit vier SVG-Diagrammen und acht Navigationszielen geprüft. |

**Beispiel aus dem Browsertest**. Ein Gast unterstützte zwei ähnliche Fragen, ein weiterer die zweite. Vor dem Bündeln waren es drei Unterstützungen. Vorschau und Bühne zeigten nach dem Zusammenführen zwei eindeutige Stimmen. Nach der Rücknahme durch den ersten Gast blieb eine Stimme übrig. Ein freigegebener Kommentar blieb sichtbar. Die ursprüngliche zweite Formulierung, die nicht freigegebene Frage und private Kennungen blieben von der Bühne fern.

## Wiederholen

Im Repository-Stamm mit Node.js 24 und Python 3 ausführen. Die lokalen Servertests benötigen freie Loopback-Ports. Die Browserläufe verwenden eigene Profile. Für die App im Live-Betrieb sind diese Entwicklungsabhängigkeiten entbehrlich.

```sh
node --test tests/echo.test.cjs tests/qa.test.cjs tests/server.test.mjs
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/echo3.cjs
node tests/hosted.cjs
node tests/bridges.cjs
python3 -m venv .venv
.venv/bin/python -m pip install "playwright>=1.48" Pillow zxing-cpp
.venv/bin/python -m playwright install chromium
ECHO_BROWSER=chromium .venv/bin/python tests/echo_e2e.py
```

Die Chromium-Skripte berücksichtigen optional `CHROMIUM_PATH`. Das Python-Skript verwendet ohne `ECHO_BROWSER` Firefox. Ein früherer lokaler Firefox-Durchlauf mit Echo 2 scheiterte beim ICE-Verbindungsaufbau. Der [historische Bericht](https://github.com/GodModeAI2025/Echo/blob/32fe152/TESTS.md) trennt diese Beobachtung von den Tests aus dem ursprünglichen ZIP.

## Grenzen und Praxistest

Die WebRTC-Tests vermitteln echte Datenkanäle lokal zwischen Browserseiten. Sie ersetzen PeerJS-Signalisierung und externe STUN-Abfragen. Firefox und Safari wurden für Echo 3 nicht abgenommen. Physische Handys, Raumakustik, Internetverbindungen, Wechsel des Netzwerks, reale Videoanbieter, Lastspitzen, Screenreader und Ausfälle der öffentlichen Vermittlung benötigen einen eigenen Test.

Der Proxy-Test verwendet simulierte Header. Ein echter Identitätsanbieter, ein Modellserver, eine dauerhafte Serverinstallation, Store-Zulassungen und die Anbieteranmeldungen waren nicht Teil der Prüfung. Die Skripte ersetzen weder einen Sicherheitsreview noch eine Freigabe für vertrauliche Daten.

Für einen Termin mit eigener Technik empfehlen sich zwei Handys im Veranstaltungsnetz, eine testweise Mitmoderation, ein zurückgehaltener Kommentar, zwei überlappende Fragen, ein Quiz mit Countdown und ein abschließender Export. Teile dabei ausschließlich die Bühne.
