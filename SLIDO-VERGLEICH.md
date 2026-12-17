# Echo und Slido im Vergleich

> Diese Dokumentation beschreibt einen früheren Stand. [Echo 5 mit den aktuellen Abläufen, Betriebsarten und Grenzen](ECHO-5.md)

**Stand 17. Dezember 2026 · Echo 4**

Grundlage sind die [deutsche Slido-Produktseite](https://www.slido.com/de/produkt) und die verlinkten Detailseiten. Die Spalte zu Echo beschreibt den Stand im Repository. Bei den externen Integrationen sind Installation und Freigabe noch erforderlich. Der [Vergleich mit AhaSlides und Typeform](VERGLEICH.md) behandelt zusätzliche Anwendungsfälle.

## Was sich für eine Veranstaltung ändert

Teilnehmende können mit **einem QR-Code** zwischen Umfrage und moderierten Publikumsfragen wechseln. Die Moderation kann Beiträge prüfen und veröffentlichen, während ein zweites Fenster auf dem Beamer nur die öffentliche Ansicht zeigt.

Wer die Erweiterungen schnell ausprobieren möchte, öffnet **Alle 31 Formate** und wählt eine Folie aus. **Vorlagen → 7 Basisformate** lädt eine fertige Beispielrunde. Für eine Gesprächsrunde genügt **Nur Q&A**. Die Vorlage **Feedback** zeigt den Fragebogen im eigenen Tempo. **Wissensquiz** enthält drei Quizfragen.

## Welche Funktionen bietet Echo?

| Funktion bei Slido | Umsetzung in Echo 4 | Wichtiger Unterschied oder Grenze |
| --- | --- | --- |
| [Bewertungen](https://community.slido.com/interactive-poll-types-210/create-and-run-a-rating-poll-855) | 1–5 und 1–10 mit zwei frei beschriftbaren Endpunkten, Durchschnitt und Verteilung. 1–5 mit Three.js. | Weitere Bereiche, Sterne, Emojis und Skalenmatrix im erweiterten Editor. Audio ist für 1–5 verfügbar. |
| [Einfach- und Mehrfachauswahl](https://community.slido.com/interactive-poll-types-210/create-and-run-a-multiple-choice-poll-854) | Im Schnelleditor zwei bis acht Optionen. Die Galerie bietet auch Bildoptionen, Auswahlgrenzen und fünf Diagrammtypen. | Bei Mehrfachauswahl kann die Summe über 100 % liegen. Audio unterstützt eine einzelne Option von höchstens fünf. |
| [Ranking](https://community.slido.com/interactive-poll-types-210/create-and-run-a-ranking-poll-727) | Teilnehmende verschieben die Einträge mit Pfeilen. Die Anzeige sortiert nach durchschnittlichen Punkten. | Der Schnelleditor verlangt alle Plätze. In der Galerie sind auch Teilrangfolgen möglich. Bei vier Optionen zählen die Plätze vier, drei, zwei und einen Punkt. |
| [Wortwolke](https://www.slido.com/features-word-cloud) | Freigabe durch die Moderation. Gleich geschriebene Begriffe werden unabhängig von Groß- und Kleinschreibung gezählt. Größe und Anzahl zeigen die Häufigkeit. | Im Schnelleditor ein Begriff bis 32 Zeichen pro Tab. In der Galerie bis zu 20 Beiträge. Manuelle Prüfung. |
| [Freitext](https://community.slido.com/interactive-poll-types-210/create-and-run-an-open-text-poll-885) | Im Schnelleditor eine änderbare Antwort mit bis zu 280 Zeichen. In der Galerie mehrere Beiträge und eine Bewertungsphase. Nach jeder inhaltlichen Änderung ist eine neue Freigabe nötig. | Die Moderation kann auch ältere Runden bis zum Sitzungsende prüfen. |
| [Live-Q&A](https://www.slido.com/features-live-qa) und [Moderation](https://community.slido.com/q-a-settings-222/use-moderation-and-manage-audience-questions-477) | Eigenständige Fragerunde oder parallel zur Umfrage. Posteingang, Freigabe, Ablehnung, Unterstützung, Hervorheben, Themenfilter, öffentliche Antwort, Beantwortet-Status, Entfernen und Pause. | Mitmoderation per widerrufbarem Link, freiwillige öffentliche Namen und Kommentare. Die Moderation kann im Arbeitsspeicher Antworten einem Tab zuordnen. |
| [Ideen](https://www.slido.com/features-ideas) | Der Q&A-Bereich kann Vorschläge sammeln und durch Unterstützung priorisieren. Die Moderation vergibt ein Thema pro Beitrag. | Das Ideenboard unterstützt Emoji-Reaktionen. Themenvorschläge lokal oder über ein optionales Modell mit manueller Prüfung. |
| [Live-Quiz](https://www.slido.com/features-live-quizzes) und [Wertung](https://community.slido.com/interactive-poll-types-210/create-and-run-a-quiz-538) | Gemeinsamer Start, optionaler Countdown, automatische Sperre, bewusste Auflösung, persönliche Punkte, Rangliste mit Gastnamen und Gesamtquote richtiger Antworten. | Die erste gültige Antwort zählt. Ein Punkt je Treffer als Standard. In der Galerie sind auch mehrere richtige Optionen, Texteingabe und ein Zeitbonus von 500 bis 1.000 Punkten möglich. Gleiche Punktzahlen teilen sich den Rang. |
| [Selbstständige Fragebögen](https://www.slido.com/features-survey) | Unter **Eigenes Tempo** navigieren Geräte unabhängig. Die Moderation sieht die Anzahl vollständig beantworteter Fragebögen und kann einzelne Fragen sperren. | Für Live-Runden bleibt der Host offen. Eine separate Serverumfrage läuft auch ohne Moderationstab. Quiz und Audio benötigen einen gemeinsamen Rundenstand. |
| [Live-Anzeige und Vorlagen](https://www.slido.com/features-live-polling) | Vier editierbare Vorlagen, eigener Entwurf, Vorschau, verdeckte Ergebnisse, separates Bühnenfenster. Optional sehen Teilnehmende nach eigener Abgabe den freigegebenen Stand auf ihrem Handy. | Der öffentliche Bildschirm läuft im selben Browserprofil wie die Moderation. Auf dem Handy ist die Länge der Textübersicht begrenzt. |
| [Auswertung](https://www.slido.com/features-analytics) und [Export](https://community.slido.com/analytics-data-exports-230/export-your-poll-results-and-q-a-questions-532) | Live-Berichte, lokale Archivierung, CSV, Excel, PNG, JSON und Druckansicht für PDF. Auswertung je Runde, vollständige Fragebögen, Quiz-Trefferquote und Q&A-Kennzahlen. | Einzelangaben aus Kurzformularen und freigegebene Texte lassen sich vor dem Start getrennt einschließen. Keine synchronisierte Cloud-Historie. |

## Was die Architektur ermöglicht

**Im Browser gut machbar.** Der Gastgeber kennt die Frage, prüft Antworten und berechnet die Verteilung. Das reicht für die Formate oben. Die WebRTC-Verbindung bleibt bei jedem Fragenwechsel bestehen. Für die Bühne reicht ein lokaler `BroadcastChannel`. Der öffentliche PeerJS-Dienst vermittelt Verbindungen. Google STUN hilft bei der Netzwerkerkennung.

**Bewusste Grenzen.** Bei einem Quiz würde die Zeit zwischen Freigabe und Eingang teilweise Netzlaufzeiten und Hintergrunddrosselung messen. Deshalb ist der Zeitbonus standardmäßig ausgeschaltet. Ohne Konto ist „eine Stimme“ technisch eine Tab-Kennung. Wer neue Tabs oder Geräte benutzt, kann zusätzliche Kennungen erhalten. Die Sitzungen sind für informelle Gruppen gedacht.

**Audio bleibt ein zweiter Eingangsweg.** Das etwa 1,7 Sekunden lange Tonpaket trägt eine Zahl von 1 bis 5. Für freie Texte, sortierte Listen und Rückmeldungen wäre ein wesentlich längeres, störanfälliges Verfahren nötig. Deshalb verwendet Echo für die neuen komplexeren Interaktionen ausschließlich WebRTC.

## Erweiterte Darstellungen

Echo bietet auch 100-Punkte-Verteilung, zweidimensionale Matrizen, Schätzfragen, Bildmarkierungen mit Dichtekarte, Formulare und Inhaltsfolien. Bilder werden lokal verkleinert und pro Gast direkt übertragen. Die [Formatübersicht](README.md#die-31-formate) führt die Eingaben und Ergebnisansichten einzeln auf und verlinkt weitere Orientierungshilfen zu Mentimeter.

## Wo die Umsetzung abweicht

| Bereich | Echo 4 | Verbleibende Grenze |
| --- | --- | --- |
| [Q&A](https://www.slido.com/features-live-qa) | Ähnliche Beiträge beim Tippen vorschlagen, Fragen mit eindeutigen Unterstützungen bündeln, Kommentare moderieren, Top 5/10, Wortfilter, geheime Einladung zur Mitmoderation. | Texte werden anhand ihrer Wörter verglichen. Menschliche Prüfung und Bestätigung sind erforderlich. Das Trennen ist in der laufenden Sitzung schrittweise möglich. Später eingegangene Stimmen verbleiben bei der Hauptfrage. |
| [Analytik](https://www.slido.com/features-analytics) | Beteiligung je Sitzung, lokale Verlaufsübersicht, Rücklauf, schwierigste Quizfrage, geschätzte Stimmung, wählbare Berichte, Diagrammbilder. | Basis sind Tabs und Sitzungen. Kein organisationsweites Dashboard mit verifizierten Personen. |
| [Spezielle Exporte](https://community.slido.com/analytics-and-exports-44/export-your-questions-poll-results-quiz-leaderboard-and-ideas-532) | Excel-Datei, optional geschlossene Antworten je Tab. Google Sheets über eigene Client-ID. | Keine namentliche Zuordnung von Abstimmungen. Die Teamumfrage hat einen gesonderten Einzelantwort-Export. |
| [Ideen und KI](https://www.slido.com/ai) | Themen und Stimmungen lokal regelbasiert oder per Modell auf dem eigenen Teamserver. Quiz und Fragebogenentwürfe aus Text. | Lokales Modell und Server erforderlich für generative KI. Modellvorschläge brauchen Prüfung. |
| Zugang, Branding und Räume | Zugangscode, Schrift, Akzent, Logo, getrennte Räume mit gemeinsamer Raumauswahl. Teammitglieder und SSO-Proxy für das optionale Backend. | Das WebRTC-Voting kennt keine verifizierte Identität. Keine automatische Provisionierung von Benutzerkonten. |
| Langfristige Umfragen | Separat betriebener Server mit SQLite, teilbaren Plänen, öffentlichem Fragebogen und Import von Vorabfragen. | GitHub Pages allein hostet den Live-Client. Eine geschlossene WebRTC-Sitzung wird nicht automatisch fortgesetzt. |
| [Einbindungen](https://www.slido.com/features-integrations) | PowerPoint und Slides fügen Ergebnis- oder QR-Bilder ein. Teams-Tab, Zoom- und Webex-Einstieg, Teilnahme neben einem [Video](https://www.slido.com/features-live-video-integration). | Integrationsquellen und Testpakete im Repository. Keine Store-Veröffentlichung, keine automatische Steuerung der Folienfolge. |
| Bildquellen | Lokale Bilder, Bildauswahl, eigene Diagramme. | Keine integrierte Pexels- oder Giphy-Suche. |
| Betrieb und Support | Direkte Verbindungen und optionaler selbst betriebener Teamserver. | Kein TURN-Dienst, keine zugesicherte Reichweite oder Zertifizierung, kein kommerzielles Servicepaket. |

## Nachweise

Die [Bedienungsanleitung](README.md) beschreibt die Schalter und Abläufe. Die [Architektur](ARCHITEKTUR.md) zeigt Datenwege und Grenzen. Der [Testbericht](TESTS.md) unterscheidet echte WebRTC-Verbindungen, simulierte Umgebungsbedingungen und offene Praxistests.
