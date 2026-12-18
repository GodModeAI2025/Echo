# Echo 5 – Prüfprotokoll

## Ergänzung vom 18. Dezember 2026 · Datenflüsse und Serverstandorte

SHA-256 der ergänzten `index.html` ist `7feb0eb3c3d97741fa116034b6e010c2cc8401a7e92ca5d0b989b98845a653bc`. Die Konfiguration von PeerJS und STUN sowie der Verbindungsaufbau bleiben unverändert.

Erneut bestanden sind alle 53 Node-Tests und die acht Chromium-Skripte `language5`, `menus5`, `echo3`, `roles5`, `live5`, `moderation5`, `reconnect5` und `support5`.

Der [Sprachtest](tests/language5.cjs) prüft den [Direktlink](https://godmodeai2025.github.io/Echo/#datenfluesse) ohne Raumbeitritt, die Anzeige bei 320 und 1.280 Pixeln sowie den Aufruf aus der Vorbereitung und einer laufenden Sitzung. Der Teilnahmelink, die Verbindung und eine noch nicht gesendete Antwort müssen erhalten bleiben. [Menüs](tests/menus5.cjs) und [Live-Sitzung](tests/echo3.cjs) prüfen die Rückkehr zur Hilfe, zum Verbindungstest, zur Codeeingabe und zum Teilen des Raumes. Die Tests ermitteln keine physischen Serverstandorte.

## Ausgangsstand vor der Ergänzung

Stand 18. Dezember 2026 · SHA-256 der geprüften `index.html` ist `6f2400e72e3d2739f93e7255e4284b91ded094acb08ea95426030600533ba3ba`.

## Ergebnisse

Bestanden sind 53 Node-Tests, 14 Chromium-Skripte, vier zusätzliche Chromium-Szenarien in Python, acht gemischte Firefox/Chromium-Läufe und die Firefox-Bedienprüfung. Dazu kommen vier Live-Durchläufe zwischen installiertem Safari und Firefox sowie zwei zwischen getrennten Firefox-Profilen. Die Prüfung umfasst die folgenden Abläufe. Der Menütest sucht sichtbare Schaltflächen ohne zugeordnete Aktion und öffnet die Hauptdialoge. Er kann die fachliche Wirkung jedes möglichen Klickpfads nicht belegen.

| Prüflauf | Ergebnis |
| --- | --- |
| [Fragetypen](tests/echo.test.cjs) und [Q&A](tests/qa.test.cjs) | 9 und 4 Tests bestanden. Eingabegrenzen, Ergebnisbildung, Schutz der Lösungen, bestehende Formate, Kommentare und Abstimmung. |
| [Neue Funktionen](tests/echo4.test.cjs) | 6 Tests bestanden. Verschachtelte Zusammenführungen und Rücknahmen, private Fragen, 34 Formate, 77 Kombinationen, Teilpunkte, Pfadwechsel, Auslassungen, Turnierbaum und Zeichengrenzen. |
| [Server](tests/server.test.mjs) | 5 Tests bestanden. Arbeitsbereiche, Rechte, simulierte SSO-Header, Pfadprüfung, Navigationsdaten, Webhook-Signatur, Empfängerfreigabe, Duplikate, Fehler und Wiederholung. |
| [Formate im Browser](tests/browser.cjs) | 34 Formate und 77 Kombinationen aus Format und Darstellung. Editor, Vorschau, Handyansicht, Bühne, Radar, Freigabe von Skizzen, Quizlösungen, Gruppierung auf der Q&A-Folie, Glücksrad, Turnier, Altentwürfe und Berichte. |
| [Live-Sitzung](tests/echo3.cjs) | Vier Gäste, Mitmoderation und Bühne. Zugangscode, Kommentare, Wortfilter, doppelte Stimmen, Trennen durch Mitmoderation, erneutes Bündeln, Rücknahme, Top 5/10, Rollenentzug und Excel. Direkt aus der Q&A-Runde drei Feedbackpfade durchlaufen. Offene Eingaben bleiben bis zur Freigabe privat. Maßnahmen bearbeiten und herunterladen. Bericht ohne Q&A prüfen. |
| [Dokumente und Teamserver](tests/hosted.cjs) | Lokaler Node-Server mit SQLite im Arbeitsspeicher. Zehn mit Chromium erzeugte PDF-Seiten und ein kleines synthetisches PPTX-Archiv mit abweichender Reihenfolge, Text und Lösung importiert. Dauerhafte Umfrage nach Schließen des Planungstabs. Bei einer Pfadkorrektur den alten Text verworfen, Abschlussseite bei 320 Pixeln, Verlauf und Übergabe an einen simulierten Empfänger geprüft. |
| [Bestehende Szenarien](tests/echo_e2e.py) | Vier Läufe in Chromium bestanden. Verschiedene Fragearten, reine Fragerunde, eigenes Tempo und Quiz-Timer. |
| [Integrationsoberflächen](tests/bridges.cjs) | Teams, PowerPoint, Webex, Zoom und Sheets in Chromium mit simulierten Anbieterschnittstellen. Kein Versand an echte Konten. |
| [Freigaben](tests/moderation5.cjs) | Leitung, Mitmoderation, zwei Gäste und Bühne. Freigabe im Fokus, Ablehnung, Rücknahme, Sperren nach Ablehnung, erneutes Einsenden, Kommentar nach Entfernung, verschiedene Quellen, 320/375/780 Pixel und Export ohne Q&A-Text. |
| [Rollenwechsel und gleichzeitige Eingaben](tests/roles5.cjs) | Leitung, Mitmoderation, zwei Gäste und Bühne. Codeeingabe erneut öffnen, Rückmeldungen nach Wiederverbindung, ungültige Kommentare, Warteschlange, Pause, Stimmenänderung beim Zusammenführen, offene Originaltexte, Status, Rechteentzug und Sitzungsende. Entfernte Fragen in geöffneten Dialogen vor Übernahme, Excel-Export und simulierter Modellanfrage prüfen. |
| [Menüs](tests/menus5.cjs) und [Live](tests/live5.cjs) | Hauptdialoge bei 320, 375, 768 und 1.280 Pixeln, Verbindungstest mit zwei Browserseiten, Q&A, Export, Fernbedienung und Entzug, Gegenpositionen und Gruppenuntergrenzen. Bei geöffnetem Live-Vergleich eine Stimme abgeben und in Anzeige, Excel-Datei und Bühne nachweisen. |
| [Sprachwechsel und Hinweise](tests/language5.cjs) | 320 und 1.280 Pixel. Wechsel in Dialogen und im laufenden Raum, getrennte Sprachen, Entwurf, Stimmen, Originaltexte bei Wortwolke, Rangliste, Matrix, Urkunde und Q&A. Lokale Manrope erfolgreich geladen, keine externen Schriftanfragen. Lizenztexte und sechs Quellprojekte geprüft. |
| [Wiederverbindung](tests/reconnect5.cjs) | Einzelne WebRTC-Warnung während der Codeeingabe, duplizierter Tab, gezielte Übernahme, falsche Prüfantwort, Wiederverbindung mit gleicher Kennung und Stimme. |
| [Ähnliche Fragen](tests/support5.cjs) | Bestätigung einer Unterstützung, geänderter Entwurf, Zeitüberschreitung und Wiederverbindung. |
| [Browserwechsel](tests/echo_e2e.py) | Playwright mit Firefox 162 und Chromium 159, jeweils als Leitung und Gast. Formate, reine Fragerunde, Befragung und Quiz-Timer in beiden Richtungen. |
| [Firefox](tests/echo_e2e.py) | Neun Hauptdialoge bei vier Breiten, Einladungs-QR, Mitmoderationslink, Auswertung und Beenden der Sitzung ohne verbundenen Gast. |
| [Spiele](tests/play5.browser.cjs) | Teams, Gleichstände, Bildziel, Bilderrätsel, Zeichnungen, Audio- und Videopausen, zwei Aufgabenfolgen, Teilpunkte und private Mediendaten. |
| [Befragungen](tests/survey5.browser.cjs) | Kombinierte Regeln, freiwillige Rückfrage, zweisprachige Feldverweise, mobile Entwürfe, Zwischenstand, Versuchslimits in parallelen Tabs und bewertete Übung mit Einladung. |
| [Veranstaltungen](tests/events5.browser.cjs) und [API](tests/events5.test.mjs) | Rechte, private Antworten, Zeitfenster, überlappende Unterstützungen, Trennen nach Neustart, Rollenwechsel, Archiv und Löschen abgelaufener Veranstaltungen. Eine absichtlich unterbrochene Bestätigung und zwei Rechteentzüge erzeugen erwartete Netzwerkfehler. Der Server speichert die wiederholte Übermittlung einmal. |
| [Teamarbeit](tests/hosted.cjs) und [MCP](tests/metrics-mcp.test.mjs) | Gemeinsames Bearbeiten und Kommentieren, geprüfte Dokumentauszüge mit simuliertem Modell, Ein- und Ausgabe des Adapters mit simuliertem Dienst. |

**Beispiel für das Trennen.** Zwölf Tabs haben A unterstützt, neun B, davon fünf beide. Der Modelltest prüft 16 gemeinsame Stimmen und anschließend wieder 12 und 9. Danach prüft er neue Gruppenstimmen, eine Rücknahme mit mehreren Ebenen und einen zurückgehaltenen Kommentar. Der Browsertest verwendet drei Unterstützungen von zwei Tabs. Nach dem Bündeln sind zwei Stimmen sichtbar, beim Trennen wieder eine und zwei. Nach erneutem Zusammenführen und Zurückziehen einer Stimme bleibt eine übrig.

## Zusätzliche Live-Prüfung unter macOS

Safari 27.2 im privaten Fenster und der installierte Firefox 162 mit eigenem Testprofil öffneten die lokale Echo-Datei über einen Loopback-Server. Beide übernahmen abwechselnd Leitung und Teilnahme. Je ein Lauf pro Richtung nutzte die normale Vermittlung über PeerJS Cloud und die Google-STUN-Konfiguration. Zwei weitere verwendeten eine lokale Vermittlung ohne externen STUN-Server. In allen vier Durchläufen öffneten beide die Lizenzansicht auf Englisch, stimmten mit dem Wert 3 ab und wechselten im laufenden Raum zurück auf Deutsch. Die Leitung zählte die Stimme, der Gast erhielt die Bestätigung. Anschließend reichte der Gast eine Testfrage ein und sah die Freigabe der Leitung.

Zwei getrennte Profile des installierten Firefox bestanden den Ablauf mit Abstimmung, Bestätigung und freigegebener Frage ebenfalls, einmal mit öffentlicher und einmal mit lokaler Vermittlung. Die nativen Prüfungen liefen mit einer temporären Teststeuerung außerhalb des Repositorys. Die folgenden Befehle decken die automatisierten Tests ab.

## Wiederholen

Im Repository-Stamm mit Node.js 24 und Python 3 ausführen. Die lokalen Servertests benötigen freie Loopback-Ports. Die Browser nutzen eigene Testprofile. [local-live.cjs](tests/local-live.cjs) stellt eine gemeinsame Testumgebung für acht der Chromium-Skripte bereit. Die Entwicklungsabhängigkeiten sind für den Live-Betrieb entbehrlich.

```sh
node --test tests/*.test.cjs tests/*.test.mjs
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/echo3.cjs
node tests/hosted.cjs
node tests/bridges.cjs
node tests/moderation5.cjs
node tests/roles5.cjs
node tests/menus5.cjs
node tests/live5.cjs
node tests/language5.cjs
node tests/reconnect5.cjs
node tests/support5.cjs
node tests/play5.browser.cjs
node tests/survey5.browser.cjs
node tests/events5.browser.cjs
python3 -m venv .venv
.venv/bin/python -m pip install "playwright>=1.48" Pillow zxing-cpp
.venv/bin/python -m playwright install chromium firefox
ECHO_BROWSER=chromium .venv/bin/python tests/echo_e2e.py
ECHO_BROWSER=firefox .venv/bin/python tests/echo_e2e.py --ui-only
.venv/bin/python tests/echo_e2e.py --mixed
```

Die Chromium-Skripte berücksichtigen optional `CHROMIUM_PATH`. Das Python-Skript verwendet ohne `ECHO_BROWSER` Firefox. Den [Stand der Prüfungen für Echo 3](https://github.com/GodModeAI2025/Echo/blob/b6216e4/TESTS.md) findest du im früheren Commit.

## Grenzen

Die automatisierten WebRTC-Tests verbinden Browserseiten mit echten Datenkanälen bei simulierter Vermittlung ohne externe STUN-Abfragen. Bei zwei Instanzen des von Playwright mitgelieferten Firefox blieb die Verbindung in allen vier Szenarien während der ICE-Prüfung hängen. Der Fehler war auch auf einer separaten Testseite ohne Echo reproduzierbar. Diese spezielle Kombination bleibt offen. Die gemischten Tests und die separaten Prüfungen mit installiertem Firefox gelangen.

Die Browser liefen auf einem Mac. Physische Handys, Raumton, Beamer, Lastspitzen, Screenreader und reale Netzwerkwechsel wurden in diesem Durchlauf nicht abgenommen. Einfache Importbeispiele belegen keine vollständige Unterstützung aller Office- oder PDF-Varianten.

Die Serverprüfungen decken lokale Abläufe ab. Kein realer Webhook-Empfänger, Modellserver, Identitätsanbieter oder App-Store wurde angebunden. Ein Sicherheitsreview und eine betriebliche Freigabe für vertrauliche Daten stehen aus. Vor einem Termin empfehlen sich zwei Handys im Veranstaltungsnetz, eine Mitmoderation und eine Proberunde mit anschließendem Export.
