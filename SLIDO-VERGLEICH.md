# Echo und Slido im Vergleich

**Stand 17. Dezember 2026 · Echo 2**

Die Slido-Angaben und Quellen stammen aus dem [mitgelieferten Vergleich](https://github.com/GodModeAI2025/Echo/blob/40297d8/SLIDO-VERGLEICH.md). Die Echo-Spalte berücksichtigt auch die [23 Formate der erweiterten Fassung](README.md#die-23-formate). Welche Funktionen Slido in welchem Tarif anbietet, ist hier ausgeklammert. Alle beschriebenen Echo-Funktionen laufen in [einer HTML-Datei](index.html).

## Was sich für eine Veranstaltung ändert

Teilnehmende können mit **einem QR-Code** zwischen Umfrage und moderierten Publikumsfragen wechseln. Die Moderation kann Beiträge prüfen und veröffentlichen, während ein zweites Fenster auf dem Beamer nur die öffentliche Ansicht zeigt.

Wer die Erweiterungen schnell ausprobieren möchte, öffnet **Alle 23 Formate** und wählt eine Folie aus. **Vorlagen → 7 Basisformate** lädt eine fertige Beispielrunde. Für eine Gesprächsrunde genügt **Nur Q&A**. Die Vorlage **Feedback** zeigt den Fragebogen im eigenen Tempo. **Wissensquiz** enthält drei Quizfragen.

## Welche Funktionen bietet Echo?

| Funktion bei Slido | Umsetzung in Echo 2 | Wichtiger Unterschied oder Grenze |
| --- | --- | --- |
| [Bewertungen](https://community.slido.com/interactive-poll-types-210/create-and-run-a-rating-poll-855) | 1–5 und 1–10 mit zwei frei beschriftbaren Endpunkten, Durchschnitt und Verteilung. 1–5 mit Three.js. | Weitere Bereiche, Sterne, Emojis und Skalenmatrix im erweiterten Editor. Audio ist für 1–5 verfügbar. |
| [Einfach- und Mehrfachauswahl](https://community.slido.com/interactive-poll-types-210/create-and-run-a-multiple-choice-poll-854) | Im Schnelleditor zwei bis acht Optionen. Die Galerie bietet auch Bildoptionen, Auswahlgrenzen und fünf Diagrammtypen. | Bei Mehrfachauswahl kann die Summe über 100 % liegen. Audio unterstützt eine einzelne Option von höchstens fünf. |
| [Ranking](https://community.slido.com/interactive-poll-types-210/create-and-run-a-ranking-poll-727) | Teilnehmende verschieben die Einträge mit Pfeilen. Die Anzeige sortiert nach durchschnittlichen Punkten. | Der Schnelleditor verlangt alle Plätze. In der Galerie sind auch Teilrangfolgen möglich. Bei vier Optionen zählen die Plätze vier, drei, zwei und einen Punkt. |
| [Wortwolke](https://www.slido.com/features-word-cloud) | Freigabe durch die Moderation. Gleich geschriebene Begriffe werden unabhängig von Groß- und Kleinschreibung gezählt. Größe und Anzahl zeigen die Häufigkeit. | Im Schnelleditor ein Begriff bis 32 Zeichen pro Tab. In der Galerie bis zu 20 Beiträge. Manuelle Prüfung. |
| [Freitext](https://community.slido.com/interactive-poll-types-210/create-and-run-an-open-text-poll-885) | Im Schnelleditor eine änderbare Antwort mit bis zu 280 Zeichen. In der Galerie mehrere Beiträge und eine Bewertungsphase. Nach jeder inhaltlichen Änderung ist eine neue Freigabe nötig. | Die Moderation kann auch ältere Runden bis zum Sitzungsende prüfen. |
| [Live-Q&A](https://www.slido.com/features-live-qa) und [Moderation](https://community.slido.com/q-a-settings-222/use-moderation-and-manage-audience-questions-477) | Eigenständige Fragerunde oder parallel zur Umfrage. Posteingang, Freigabe, Ablehnung, Unterstützung, Hervorheben, Themenfilter, öffentliche Antwort, Beantwortet-Status, Entfernen und Pause. | Ein moderierender Browser. Beiträge erscheinen ohne Namen. Die Moderation kann im Arbeitsspeicher Antworten einem Tab zuordnen. |
| [Ideen](https://www.slido.com/features-ideas) | Der Q&A-Bereich kann Vorschläge sammeln und durch Unterstützung priorisieren. Die Moderation vergibt ein Thema pro Beitrag. | Das Ideenboard unterstützt Emoji-Reaktionen. Die Moderation vergibt die Themen selbst. |
| [Live-Quiz](https://www.slido.com/features-live-quizzes) und [Wertung](https://community.slido.com/interactive-poll-types-210/create-and-run-a-quiz-538) | Gemeinsamer Start, optionaler Countdown, automatische Sperre, bewusste Auflösung, persönliche Punkte, Rangliste mit Gastnamen und Gesamtquote richtiger Antworten. | Die erste gültige Antwort zählt. Ein Punkt je Treffer als Standard. In der Galerie sind auch mehrere richtige Optionen, Texteingabe und ein Zeitbonus von 500 bis 1.000 Punkten möglich. Gleiche Punktzahlen teilen sich den Rang. |
| [Selbstständige Fragebögen](https://www.slido.com/features-survey) | Unter **Eigenes Tempo** navigieren Geräte unabhängig. Die Moderation sieht die Anzahl vollständig beantworteter Fragebögen und kann einzelne Fragen sperren. | Die Sitzung muss während der Erhebung offen sein. Quiz und Audio benötigen einen gemeinsamen Rundenstand. |
| [Live-Anzeige und Vorlagen](https://www.slido.com/features-live-polling) | Vier editierbare Vorlagen, eigener Entwurf, Vorschau, verdeckte Ergebnisse, separates Bühnenfenster. Optional sehen Teilnehmende nach eigener Abgabe den freigegebenen Stand auf ihrem Handy. | Der öffentliche Bildschirm läuft im selben Browserprofil wie die Moderation. Auf dem Handy ist die Länge der Textübersicht begrenzt. |
| [Auswertung](https://www.slido.com/features-analytics) und [Export](https://community.slido.com/analytics-data-exports-230/export-your-poll-results-and-q-a-questions-532) | Live-Berichte, lokale Archivierung, CSV, JSON und Druckansicht für PDF. Auswertung je Runde, vollständige Fragebögen, Quiz-Trefferquote und Q&A-Kennzahlen. | Einzelangaben aus Kurzformularen und freigegebene Texte lassen sich vor dem Start getrennt einschließen. Keine synchronisierte Cloud-Historie. |

## Was die Architektur ermöglicht

**Im Browser gut machbar.** Der Gastgeber kennt die Frage, prüft Antworten und berechnet die Verteilung. Das reicht für die Formate oben. Die WebRTC-Verbindung bleibt bei jedem Fragenwechsel bestehen. Für die Bühne reicht ein lokaler `BroadcastChannel`. Der öffentliche PeerJS-Dienst vermittelt Verbindungen. Google STUN hilft bei der Netzwerkerkennung.

**Bewusste Grenzen.** Bei einem Quiz würde die Zeit zwischen Freigabe und Eingang teilweise Netzlaufzeiten und Hintergrunddrosselung messen. Deshalb ist der Zeitbonus standardmäßig ausgeschaltet. Ohne Konto ist „eine Stimme“ technisch eine Tab-Kennung. Wer neue Tabs oder Geräte benutzt, kann zusätzliche Kennungen erhalten. Die Sitzungen sind für informelle Gruppen gedacht.

**Audio bleibt ein zweiter Eingangsweg.** Das etwa 1,7 Sekunden lange Tonpaket trägt eine Zahl von 1 bis 5. Für freie Texte, sortierte Listen und Rückmeldungen wäre ein wesentlich längeres, störanfälliges Verfahren nötig. Deshalb verwendet Echo für die neuen komplexeren Interaktionen ausschließlich WebRTC.

## Erweiterte Darstellungen

Echo bietet auch 100-Punkte-Verteilung, zweidimensionale Matrizen, Schätzfragen, Bildmarkierungen mit Dichtekarte, Formulare und Inhaltsfolien. Bilder werden lokal verkleinert und pro Gast direkt übertragen. Die [Formatübersicht](README.md#die-23-formate) führt die Eingaben und Ergebnisansichten einzeln auf und verlinkt weitere Orientierungshilfen zu Mentimeter.

## Was offen bleibt

| Möglichkeit | Aufwand und Entscheidung |
| --- | --- |
| Automatischer Wortfilter | Im Browser möglich. Ein lokaler Sprachfilter kann hilfreiche Begriffe falsch sperren und beleidigende Varianten übersehen. Echo verwendet eine explizite Freigabe. |
| Zusätzliche Moderatoren | Eine eigene WebRTC-Rolle mit getrennten Schlüsseln, Rechteprüfung und Konfliktbehandlung wäre machbar. Das Bühnenfenster hat ausschließlich Anzeigefunktionen. |
| Zugangscode und verifizierte Identität | Ein lokaler Code könnte spontane Beitritte erschweren. Er belegt weder die Identität noch die Einmaligkeit einer Teilnahme. Für Unternehmens-SSO braucht es eine vertrauenswürdige Identitätsquelle. |
| Dauerhafte Links vor und nach dem Termin | Weiterlaufende Erhebungen bei geschlossenem Gastgeber und Wiederherstellung auf einem anderen Gerät benötigen einen dauerhaft erreichbaren Empfänger und gegebenenfalls gemeinsamen Speicher. IndexedDB bewahrt nur den lokalen Bericht. |
| Große oder abgeschottete Netze | Pro Person entsteht ein direkter Kanal zur Moderation. Ein TURN-Relay könnte bei gesperrten Routen helfen, bräuchte aber Infrastruktur und würde Datenverkehr weiterleiten. Echo enthält keine TURN-Konfiguration und keine Zusage für eine bestimmte Gruppengröße. |
| [Präsentations- und Konferenzintegrationen](https://www.slido.com/features-integrations) | Die Bühne lässt sich als Fenster teilen. Native Add-ins für PowerPoint, Webex, Teams, Zoom und Google Slides würden eigene Freigaben, Pakete oder APIs erfordern. |
| [KI-Assistenz](https://www.slido.com/ai), automatische Themen und Stimmungsanalyse | Ein externer Dienst würde neue Empfänger für Publikumsdaten einführen. Lokale Modelle vergrößern die Datei und erhöhen die Geräteanforderungen. Echo belässt die Einordnung bei der Moderation. |

## Nachweise

Die [Bedienungsanleitung](README.md) beschreibt die Schalter und Abläufe. Die [Architektur](ARCHITEKTUR.md) zeigt Datenwege und Grenzen. Der [Testbericht](TESTS.md) unterscheidet echte WebRTC-Verbindungen, simulierte Umgebungsbedingungen und offene Praxistests.
