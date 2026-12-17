# Echo 4 – Prüfprotokoll

Stand 17. Dezember 2026 · SHA-256 der geprüften `index.html` ist `5f886066eedbdd1c578dc948e6161fca7ba862b6edf33122eebb1cecba786645`.

## Ergebnisse

| Prüflauf | Ergebnis |
| --- | --- |
| [Fragetypen](tests/echo.test.cjs) und [Q&A](tests/qa.test.cjs) | 9 und 4 Tests bestanden. Eingabegrenzen, Ergebnisbildung, Schutz der Lösungen, bestehende Formate, Kommentare und Abstimmung. |
| [Neue Funktionen](tests/echo4.test.cjs) | 6 Tests bestanden. Verschachtelte Zusammenführungen und Rücknahmen, private Fragen, 31 Formate, 74 Kombinationen, Teilpunkte, Pfadwechsel, Auslassungen, Turnierbaum und Zeichengrenzen. |
| [Server](tests/server.test.mjs) | 4 Tests bestanden. Arbeitsbereiche, Rechte, simulierte SSO-Header, Pfadprüfung, Navigationsdaten, Webhook-Signatur, Empfängerfreigabe, Duplikate, Fehler und Wiederholung. |
| [Formate im Browser](tests/browser.cjs) | 31 Formate und 74 Kombinationen aus Format und Darstellung. Editor, Vorschau, Handyansicht, Bühne, Radar, Freigabe von Skizzen, Quizlösungen, Gruppierung auf der Q&A-Folie, Glücksrad, Turnier, Altentwürfe und Berichte. |
| [Live-Sitzung](tests/echo3.cjs) | Vier Gäste, Mitmoderation und Bühne. Zugangscode, Kommentare, Wortfilter, doppelte Stimmen, Trennen durch Mitmoderation, erneutes Bündeln, Rücknahme, Top 5/10, Rollenentzug und Excel. Direkt aus der Q&A-Runde drei Feedbackpfade durchlaufen. Offene Eingaben bleiben bis zur Freigabe privat. Maßnahmen bearbeiten und herunterladen. Bericht ohne Q&A prüfen. |
| [Dokumente und Teamserver](tests/hosted.cjs) | Lokaler Node-Server mit SQLite im Arbeitsspeicher. Zehn mit Chromium erzeugte PDF-Seiten und ein kleines synthetisches PPTX-Archiv mit abweichender Reihenfolge, Text und Lösung importiert. Dauerhafte Umfrage nach Schließen des Planungstabs. Bei einer Pfadkorrektur den alten Text verworfen, Abschlussseite bei 320 Pixeln, Verlauf und Übergabe an einen simulierten Empfänger geprüft. |
| [Bestehende Szenarien](tests/echo_e2e.py) | Vier Läufe in Chromium bestanden. Verschiedene Fragearten, reine Fragerunde, eigenes Tempo und Quiz-Timer. |
| [Integrationsoberflächen](tests/bridges.cjs) | Teams, PowerPoint, Webex, Zoom und Sheets in Chromium mit simulierten Anbieterschnittstellen. Kein Versand an echte Konten. |
| Weitere Prüfungen | Breiten von 320, 375, 768 und 1.280 Pixeln für den Zuordnungs- und Pfadeditor sowie die Offline-Anleitung. Vier SVG-Diagramme und acht Navigationsziele. HTML-IDs, Links, JavaScript-Syntax und Inhalt des Teams-Pakets geprüft. |

**Beispiel für das Trennen.** Zwölf Tabs haben A unterstützt, neun B, davon fünf beide. Der Modelltest prüft 16 gemeinsame Stimmen und anschließend wieder 12 und 9. Danach prüft er neue Gruppenstimmen, eine Rücknahme mit mehreren Ebenen und einen zurückgehaltenen Kommentar. Der Browsertest verwendet drei Unterstützungen von zwei Tabs. Nach dem Bündeln sind zwei Stimmen sichtbar, beim Trennen wieder eine und zwei. Nach erneutem Zusammenführen und Zurückziehen einer Stimme bleibt eine übrig.

## Wiederholen

Im Repository-Stamm mit Node.js 24 und Python 3 ausführen. Die lokalen Servertests benötigen freie Loopback-Ports. Chromium nutzt eigene Testprofile. Die Entwicklungsabhängigkeiten sind für den Live-Betrieb entbehrlich.

```sh
node --test tests/echo.test.cjs tests/qa.test.cjs tests/echo4.test.cjs tests/server.test.mjs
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

Die Chromium-Skripte berücksichtigen optional `CHROMIUM_PATH`. Das Python-Skript verwendet ohne `ECHO_BROWSER` Firefox. Den [Stand der Prüfungen für Echo 3](https://github.com/GodModeAI2025/Echo/blob/b6216e4/TESTS.md) findest du im früheren Commit.

## Grenzen

Die WebRTC-Tests verbinden lokale Browserseiten mit echten Datenkanälen bei simuliertem Signalisierungsdienst und abgeschalteten externen STUN-Abfragen. Weder die öffentlichen Vermittlungsdienste noch physische Handys, Safari, Firefox, Lastspitzen, Screenreader oder reale Netzwerkwechsel wurden in diesem Durchlauf abgenommen. Einfache Importbeispiele belegen keine vollständige Unterstützung aller Office- oder PDF-Varianten.

Die Serverprüfungen decken lokale Abläufe ab. Kein realer Webhook-Empfänger, Modellserver, Identitätsanbieter oder App-Store wurde angebunden. Ein Sicherheitsreview und eine betriebliche Freigabe für vertrauliche Daten stehen aus. Vor einem Termin empfehlen sich zwei Handys im Veranstaltungsnetz, eine Mitmoderation und eine Proberunde mit anschließendem Export.
