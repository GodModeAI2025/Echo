# Echo und Slido im Vergleich

**Stand 17. Dezember 2026 · Echo 2**

Die öffentlich zugänglichen Produktseiten und Hilfetexte von Slido bilden die Vergleichsgrundlage. Welche Funktionen Slido in welchem Tarif anbietet, ist hier ausgeklammert. Alle beschriebenen Echo-Funktionen laufen in [einer HTML-Datei](index.html).

## Was sich für eine Veranstaltung ändert

Vorher konnte Echo eine Folge von Fragen mit Werten von 1 bis 5 auswerten. Jetzt können Teilnehmende mit **einem QR-Code** zwischen Umfrage und moderierten Publikumsfragen wechseln. Die Moderation kann Beiträge prüfen und veröffentlichen, während ein zweites Fenster auf dem Beamer nur die öffentliche Ansicht zeigt.

Wer die Erweiterungen schnell ausprobieren möchte, öffnet **Vorlagen → Alle Formate**. Für eine Gesprächsrunde genügt **Nur Q&A**. Die Vorlage **Feedback** zeigt den Fragebogen im eigenen Tempo. **Wissensquiz** enthält drei Quizfragen.

## Umgesetzt und praktisch geprüft

| Funktion bei Slido | Umsetzung in Echo 2 | Wichtiger Unterschied oder Grenze |
| --- | --- | --- |
| [Bewertungen](https://community.slido.com/interactive-poll-types-210/create-and-run-a-rating-poll-855) | 1–5 und 1–10 mit zwei frei beschriftbaren Endpunkten, Durchschnitt und Verteilung. 1–5 mit Three.js. | Feste Längen. Audio ist für 1–5 verfügbar. |
| [Einfach- und Mehrfachauswahl](https://community.slido.com/interactive-poll-types-210/create-and-run-a-multiple-choice-poll-854) | Zwei bis acht Optionen. Die Prozentwerte beziehen sich auf abgegebene Stimmzettel. | Bei Mehrfachauswahl kann die Summe über 100 % liegen. Audio unterstützt eine einzelne Option von höchstens fünf. |
| [Ranking](https://community.slido.com/interactive-poll-types-210/create-and-run-a-ranking-poll-727) | Teilnehmende verschieben die Einträge mit Pfeilen. Die Anzeige sortiert nach durchschnittlichen Punkten. | Echo verlangt alle Plätze. Bei vier Optionen zählen die Plätze vier, drei, zwei und einen Punkt. |
| [Wortwolke](https://www.slido.com/features-word-cloud) | Freigabe durch die Moderation. Gleich geschriebene Begriffe werden unabhängig von Groß- und Kleinschreibung gezählt. Größe und Anzahl zeigen die Häufigkeit. | Ein veränderbarer Begriff oder eine kurze Wortgruppe mit bis zu 32 Zeichen pro Tab. Manuelle Prüfung. |
| [Freitext](https://community.slido.com/interactive-poll-types-210/create-and-run-an-open-text-poll-885) | Eine änderbare Antwort mit bis zu 280 Zeichen. Nach jeder inhaltlichen Änderung ist eine neue Freigabe nötig. | Die Moderation kann auch ältere Runden bis zum Sitzungsende prüfen. |
| [Live-Q&A](https://www.slido.com/features-live-qa) und [Moderation](https://community.slido.com/q-a-settings-222/use-moderation-and-manage-audience-questions-477) | Eigenständige Fragerunde oder parallel zur Umfrage. Posteingang, Freigabe, Ablehnung, Unterstützung, Hervorheben, Themenfilter, öffentliche Antwort, Beantwortet-Status, Entfernen und Pause. | Ein moderierender Browser. Beiträge erscheinen ohne Namen. Die Moderation kann im Arbeitsspeicher Antworten einem Tab zuordnen. |
| [Ideen](https://www.slido.com/features-ideas) | Der Q&A-Bereich kann Vorschläge sammeln und durch Unterstützung priorisieren. Die Moderation vergibt ein Thema pro Beitrag. | Kein eigenständiger Ideenmodus mit KI-Kategorien oder Emoji-Reaktionen. |
| [Live-Quiz](https://www.slido.com/features-live-quizzes) und [Wertung](https://community.slido.com/interactive-poll-types-210/create-and-run-a-quiz-538) | Gemeinsamer Start, optionaler Countdown, automatische Sperre, bewusste Auflösung, persönliche Punkte, Rangliste mit Gastnamen und Gesamtquote richtiger Antworten. | Pro Frage eine richtige Option, die erste gültige Antwort zählt. Echo vergibt einen Punkt je Treffer. Slido berücksichtigt auch die Antwortgeschwindigkeit. Bei Echo teilen sich gleiche Punktzahlen einen Platz. |
| [Selbstständige Fragebögen](https://www.slido.com/features-survey) | Unter **Eigenes Tempo** navigieren Geräte unabhängig. Die Moderation sieht die Anzahl vollständig beantworteter Fragebögen und kann einzelne Fragen sperren. | Die Sitzung muss während der Erhebung offen sein. Quiz und Audio benötigen einen gemeinsamen Rundenstand. |
| [Live-Anzeige und Vorlagen](https://www.slido.com/features-live-polling) | Vier editierbare Vorlagen, eigener Entwurf, Vorschau, verdeckte Ergebnisse, separates Bühnenfenster. Optional sehen Teilnehmende nach eigener Abgabe den freigegebenen Stand auf ihrem Handy. | Der öffentliche Bildschirm läuft im selben Browserprofil wie die Moderation. Auf dem Handy ist die Länge der Textübersicht begrenzt. |
| [Auswertung](https://www.slido.com/features-analytics) und [Export](https://community.slido.com/analytics-data-exports-230/export-your-poll-results-and-q-a-questions-532) | Live-Berichte, lokale Archivierung, CSV, JSON und Druckansicht für PDF. Auswertung je Runde, vollständige Fragebögen, Quiz-Trefferquote und Q&A-Kennzahlen. | Keine personenbezogene Exporttabelle oder synchronisierte Cloud-Historie. Freigegebene Textinhalte lassen sich vor dem Start ausdrücklich einschließen. |

## Was die Architektur ermöglicht

**Im Browser gut machbar.** Der Gastgeber kennt die Frage, prüft Antworten und berechnet die Verteilung. Das reicht für die Formate oben. Die WebRTC-Verbindung bleibt bei jedem Fragenwechsel bestehen. Für die Bühne reicht ein lokaler `BroadcastChannel`. Der öffentliche PeerJS-Dienst vermittelt Verbindungen. Google STUN hilft bei der Netzwerkerkennung.

**Bewusste Grenzen.** Bei einem Quiz würde die Zeit zwischen Freigabe und Eingang teilweise Netzlaufzeiten und Hintergrunddrosselung messen. Die reine Trefferwertung vermeidet diesen unfairen Vorteil. Ohne Konto ist „eine Stimme“ technisch eine Tab-Kennung. Wer neue Tabs oder Geräte benutzt, kann zusätzliche Kennungen erhalten. Die Sitzungen sind für informelle Gruppen gedacht.

**Audio bleibt ein zweiter Eingangsweg.** Das etwa 1,7 Sekunden lange Tonpaket trägt eine Zahl von 1 bis 5. Für freie Texte, sortierte Listen und Rückmeldungen wäre ein wesentlich längeres, störanfälliges Verfahren nötig. Deshalb verwendet Echo für die neuen komplexeren Interaktionen ausschließlich WebRTC.

## Was offen bleibt

| Möglichkeit | Aufwand und Entscheidung |
| --- | --- |
| Bilder in Fragen | Lokal machbar mit geprüften Bildformaten, Verkleinerung und Übertragung in Teilstücken. Jede zusätzliche Datei vervielfacht den Upload des Gastgebers. Die aktuelle Version überträgt kompakte JSON-Nachrichten. |
| Weitere Diagramme und automatischer Wortfilter | Im Browser möglich. Ein lokaler Sprachfilter kann hilfreiche Begriffe falsch sperren und beleidigende Varianten übersehen. Echo verwendet eine explizite Freigabe. |
| Zusätzliche Moderatoren | Eine eigene WebRTC-Rolle mit getrennten Schlüsseln, Rechteprüfung und Konfliktbehandlung wäre machbar. Das Bühnenfenster hat ausschließlich Anzeigefunktionen. |
| Zugangscode und verifizierte Identität | Ein lokaler Code könnte spontane Beitritte erschweren. Er belegt weder die Identität noch die Einmaligkeit einer Teilnahme. Für Unternehmens-SSO braucht es eine vertrauenswürdige Identitätsquelle. |
| Dauerhafte Links vor und nach dem Termin | Weiterlaufende Erhebungen bei geschlossenem Gastgeber und Wiederherstellung auf einem anderen Gerät benötigen einen dauerhaft erreichbaren Empfänger und gegebenenfalls gemeinsamen Speicher. IndexedDB bewahrt nur den lokalen Bericht. |
| Große oder abgeschottete Netze | Pro Person entsteht ein direkter Kanal zur Moderation. Ein TURN-Relay könnte bei gesperrten Routen helfen, bräuchte aber Infrastruktur und würde Datenverkehr weiterleiten. Echo enthält keine TURN-Konfiguration und keine Zusage für eine bestimmte Gruppengröße. |
| [Präsentations- und Konferenzintegrationen](https://www.slido.com/features-integrations) | Die Bühne lässt sich als Fenster teilen. Native Add-ins für PowerPoint, Webex, Teams, Zoom und Google Slides würden eigene Freigaben, Pakete oder APIs erfordern. |
| [KI-Assistenz](https://www.slido.com/ai), automatische Themen und Stimmungsanalyse | Ein externer Dienst würde neue Empfänger für Publikumsdaten einführen. Lokale Modelle vergrößern die Datei und erhöhen die Geräteanforderungen. Echo belässt die Einordnung bei der Moderation. |

## Nachweise

Die [Bedienungsanleitung](README.md) beschreibt die Schalter und Abläufe. Die [Architektur](ARCHITEKTUR.md) zeigt Datenwege und Grenzen. Der [Testbericht](TESTS.md) unterscheidet echte WebRTC-Verbindungen, simulierte Umgebungsbedingungen und offene Praxistests.
