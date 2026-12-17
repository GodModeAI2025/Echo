# Echo 2 – Testbericht

**Stand 17. Dezember 2026**

## Zusammengeführte Fassung mit allen 23 Formaten

SHA-256 der geprüften `index.html` ist `94d0b6efd307b715282af81205df527e9ddd4eacd48a63a398df6d77c804eb6b`.

| Prüflauf | Ergebnis |
| --- | --- |
| [Modelltests](tests/echo.test.cjs) | 9 von 9 bestanden. Geprüft wurden zulässige Antworten, Auswertung, verschachtelte Fragen und das Zurückhalten von Lösungen. |
| [Erweiterter Browsertest](tests/browser.cjs) in Chromium | Alle 23 Formate erstellt, in der Vorschau geöffnet und als Entwurf erneut geladen. Live-Sitzung mit Gast und separater Bühne, 65 Kombinationen aus Format und Ansicht durchlaufen. Moderation, Reaktionen, Quiz, Wiederverbindung, Archiv, CSV und JSON geprüft. |
| Früherer Entwurf und Datensparsamkeit | Laden einer älteren Folienliste, erneute Freigabe nach Textänderung und Ausschluss der vorgesehenen Testtexte und Formularfelder aus CSV und JSON bestanden. Bei aktivierter Übernahme waren die Formulardaten im Export enthalten und auf der Bühne ausgeblendet. |
| Darstellung | Editor für Einfachauswahl bei 320, 360, 375, 500, 768, 1.024 und 1.440 Pixeln ohne horizontalen Überlauf. Bei allen 23 Formaten die Breite der Gastseite geprüft. |
| [Vier Szenarien aus Echo 2](tests/echo_e2e.py) in Chromium | Sowohl mit der gelieferten HTML-Datei als auch mit der integrierten Fassung bestanden. Beide QR-Codes dekodiert, zwei Teilnehmerseiten verbunden, vier Abläufe einschließlich Q&A, eigenem Tempo und Quiz mit Zehn-Sekunden-Timer ausgeführt. |
| Offline-Dokumentation | In Chromium bei 320, 375, 768 und 1.280 Pixeln alle acht Navigationsziele aufgerufen und die vier eingebetteten SVG-Diagramme geprüft. Kein horizontaler Seitenüberlauf. |
| Firefox | In dieser lokalen Testumgebung scheiterte der Aufbau des WebRTC-Datenkanals bei der ICE-Verbindungsprüfung. Ein vollständiger Firefox-Durchlauf ließ sich hier nicht bestätigen. |

Die neuen Browserläufe verwenden isolierte Profile und lokale Vermittlung. Die Browser übertragen die Daten über echte WebRTC-Kanäle auf demselben Rechner. Der Test ersetzt die öffentliche Signalisierung und deaktiviert STUN. Der Videotest prüft mit einem Platzhalter, dass Reaktionen einen vorhandenen Player nicht entfernen. Externe Wiedergabe, physische Geräte, Akustik im Raum, öffentliche Vermittlung und das Veranstaltungsnetz waren nicht Teil dieser Läufe.

## Tests wiederholen

Für die Modelltests genügt Node.js. Die beiden Browserläufe erfordern Playwright mit Chromium. Die Python-Variante benötigt außerdem Pillow und zxing-cpp. Die Befehle sind für eine lokale Testkopie gedacht.

```bash
node --test tests/echo.test.cjs
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs

python3 -m venv .venv
.venv/bin/python -m pip install "playwright>=1.48" Pillow zxing-cpp
.venv/bin/python -m playwright install chromium
ECHO_BROWSER=chromium .venv/bin/python tests/echo_e2e.py
```

Der Python-Test verwendet ohne `ECHO_BROWSER` Firefox. Installiere diesen gegebenenfalls mit `.venv/bin/python -m playwright install firefox`. Beide Chromium-Tests können über `CHROMIUM_PATH` eine vorhandene Programmdatei verwenden. Das Paket für den eigentlichen Betrieb braucht nur die `index.html`.

## Mitgelieferter Testbericht zur ursprünglichen Echo-2-Datei

Die folgenden Angaben stammen aus dem [Bericht des ZIP-Pakets](https://github.com/GodModeAI2025/Echo/blob/40297d8/TESTS.md). Sie beziehen sich ausschließlich auf die dort angegebene Prüfsumme. Das gilt auch für die Aussagen zu Firefox, öffentlichen Diensten, Barrierefreiheit, Druck und WebGL.

<details>
<summary>Ergebnisse aus dem gelieferten Bericht anzeigen</summary>

Getestet wurde die statische `index.html` mit der SHA-256-Prüfsumme `359870a64dd9c07acf1222d66e214ff8ce6d190e1fa333478189f762c2df57f3`. Die Tests verwendeten erfundene Inhalte in isolierten Browserprofilen.

### Ergebnisse laut Paket

Die vier Szenarien des [mitgelieferten Browsertests](https://github.com/GodModeAI2025/Echo/blob/40297d8/tests/echo_e2e.py) liefen in Firefox erfolgreich durch. Ein zusätzlicher Durchlauf verwendete die öffentliche PeerJS-Vermittlung und zwei echte WebRTC-Verbindungen. Die HTML-Datei kam bei diesen Tests aus dem lokalen Projekt. Es wurde keine öffentliche Bereitstellung vorausgesetzt.

| Fall | Geprüftes Verhalten | Ergebnis |
| --- | --- | --- |
| Gemeinsamer QR-Code | QR-Bilder der Moderation und Bühne maschinell dekodiert. Beide Gäste traten mit derselben Adresse bei. Der Link blieb bei allen Fragen gleich. | Bestanden |
| Verbindung | Zwei Teilnehmerseiten meldeten WebRTC-Zustand `connected`. Nach Neuladen und nach einer getrennten Verbindung erschien die vorherige Antwort erneut. | Bestanden |
| Skala und Ton | Eine als Audiopaket nachgereichte Änderung ersetzte die WebRTC-Stimme desselben Tabs. Veraltete Pakete, fehlerhafte Prüfsummen und ungültige Werte blieben ohne Wirkung. | Bestanden |
| Auswahl und Ranking | Verdeckte Zwischenstände, Freigabe, Mehrfachauswahl mit Anteilen von 100 % und 50 %, Ablehnung doppelter Indizes und mittlere Rankingwerte 2,5 / 2,5 / 1 geprüft. | Bestanden |
| Textmoderation | „Köln“ und „köln“ wurden nach Freigabe zusammengezählt. Eine Änderung erforderte erneute Freigabe. Ein Klick auf eine veraltete Fassung konnte die neue Eingabe nicht veröffentlichen. Frühere Runden blieben prüfbar. | Bestanden |
| Q&A | Parallel zur Abstimmung und eigenständig getestet. Eingang, Freigabe, Pause, Ablehnung, Unterstützung und Rücknahme, Hervorheben, Thema, Antwort, Entfernen und erneuter Beitritt funktionierten. HTML-ähnliche Eingaben wurden als Text dargestellt. | Bestanden |
| Quiz | Frage und Optionen blieben auf dem Handy bis zum Start verborgen, die richtige Lösung bis zur Auflösung. Der echte Zehn-Sekunden-Timer sperrte die Runde. Zweite und verspätete Stimmen änderten das Ergebnis nicht. Rangliste, Gleichstand und Trefferquote geprüft. | Bestanden |
| Eigenes Tempo | Unterschiedliche Seiten auf zwei Geräten, Navigation, Änderung einer abgegebenen Bewertung, 10er-Skala, Sperre einer einzelnen Frage, Wiederverbindung und vollständige Abgaben geprüft. | Bestanden |
| Handyansicht | Sichtbare Ergebnisse erreichten nur Geräte mit eigener Abgabe für die jeweilige Frage. Verdeckte Verteilungen und nicht freigegebene Texte blieben aus der Ansicht. Ein Widerruf entfernte den Beitrag. | Bestanden |
| Lokaler Speicher | Entwurf laden und löschen, Altformat für Skalenentwürfe und Berichte lesen, Sitzung speichern, neu laden, exportieren und löschen. Eine blockierte IndexedDB ließ die Abstimmung und den Export weiterlaufen. | Bestanden |
| Export | CSV und JSON mit allen Fragetypen und Q&A, konsistente Spaltenzahl, Umlaute, Anführungszeichen, typische Formelanfänge, ausgeschaltete Textübernahme und Ausschluss von Kennungen. PDF in Chromium erzeugt und den Textinhalt geprüft. | Bestanden |
| Audioverarbeitung | Im Chromium-Test liefen drei synthetische Tonfolgen über einen digitalen MediaStream in den echten AudioWorklet-Decoder. Die Werte 1, 5 und 3 kamen an. Schließen des Mikrofons stoppte den Stream. | Bestanden |
| Darstellung | Three.js-Canvas und CSS-Alternative ohne WebGL geprüft. 17 Ansichten in 20 Breiten von 320 bis 1.920 Pixeln ohne festgestellten horizontalen Seitenüberlauf. | Bestanden |
| Automatische Barrierefreiheitsprüfung | axe-core 4.10.3 meldete bei 18 Ansichten keine Verstöße für die ausgewählten WCAG-2.0- und WCAG-2.1-Regeln der Stufen A und AA. | Bestanden |
| Lokale Datei | Firefox öffnete die Einzeldatei einschließlich des lokalen Bühnenfensters und zeigte den Hinweis auf den lokalen Link. Die verwaltete Chromium-Umgebung sperrte `file://`, dort erfolgten die App-Tests über die Test-HTTPS-Adresse. | Firefox bestanden |
| Dokumentation | Vier Mermaid-Quellen geparst, als SVG und PNG gerendert, Einbettung ohne JavaScript sowie die Navigation der Offline-Dokumentation bei 320, 375, 768 und 1.280 Pixeln geprüft. Die Protokoll- und Exportbeispiele stammen aus dem getesteten Programm. | Bestanden |

</details>

## Grenzen und Praxistest

Die Browserseiten liefen auf einem Rechner. Mobile Fenstergrößen ersetzen weder echte Smartphone-Browser noch unterschiedliche Netzwerkpfade. Die digitale Audio-Schleife misst keine Raumakustik. Der automatische Barrierefreiheitstest ersetzt keine manuelle Prüfung mit Tastatur und Screenreader. Es gibt keine Last- oder Verfügbarkeitszusage.

Für einen Termin empfiehlt sich ein Probelauf mit der vorgesehenen HTTPS-Adresse, zwei physischen Handys und dem tatsächlichen Veranstaltungsnetz.

1. QR-Code auf beiden Geräten scannen und die Bestätigung einer Stimme prüfen.
2. Auf dem Beamer nur das Bühnenfenster teilen. Einen Testbeitrag zuerst zurückhalten und danach freigeben.
3. Eine Quizrunde mit Countdown durchführen und auflösen.
4. Eine 5er-Skala öffnen. Einen Wert per WebRTC und vom selben Gerät einen anderen per Ton senden. Die Gesamtzahl der Stimmen muss gleich bleiben.
5. Die Sitzung beenden, exportieren und die Dateien mit der gewünschten Tabellenkalkulation öffnen.
