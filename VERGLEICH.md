# Echo 4 im Vergleich mit AhaSlides und Typeform

> Diese Dokumentation beschreibt einen früheren Stand. [Echo 5 mit den aktuellen Abläufen, Betriebsarten und Grenzen](ECHO-5.md)

Stand 17. Dezember 2026 · [Echo öffnen](https://godmodeai2025.github.io/Echo/) · [Bedienung](README.md) · [Prüfprotokoll](TESTS.md) · [Slido](SLIDO-VERGLEICH.md)

Die [ausführliche Untersuchung für Echo 3](https://github.com/GodModeAI2025/Echo/blob/b6216e4/VERGLEICH.md) beschreibt die Ausgangslage, verlinkt die Quellen und enthält die ursprünglichen Vorschläge. Hier ist für die priorisierten Erweiterungen dokumentiert, was du in Echo 4 ausprobieren kannst. Das Ergebnis sind **31 Formate mit 74 Kombinationen aus Format und Darstellung**. Anbieter zählen Formate, Ansichten und Spiele unterschiedlich.

## Von der Frage zur Entscheidung

| Erweiterung | Wo du sie findest | So prüfst du sie |
| --- | --- | --- |
| 1 · Fragen trennen | **Q&A → Fragen trennen** | Bündele zwei Fragen mit zum Teil denselben Stimmen. Trenne sie wieder. Bei 12 und 9 Stimmen und fünf Überschneidungen stehen erst 16, danach wieder 12 und 9 Stimmen da. Spätere Rücknahmen gelten für beide Ursprünge. Neue Gruppenstimmen bleiben bei der Hauptfrage. |
| 2 · Dynamische Folgefragen | **Q&A → Nachfrage starten** oder **Werkzeuge → Feedback mit Verzweigungen** | Wähle 1, 3 und 5 Sterne. Die drei Pfade fragen nach Hindernissen, Verbesserungen oder guten Beispielen. Prüfe mit **Zurück**, dass eine Antwort aus einem verworfenen Pfad entfällt. |

Die Moderation kann nach der Freigabe der Texte unter **Auswertung** ähnliche Antworten als sortierte Vorschläge prüfen, umformulieren und auswählen. Ein Download der Maßnahmenliste ist bei aktivierter Textübernahme möglich. Grundlage ist die Zahl beteiligter Tabs je Thema und Feld. Die Gruppierung ist eine Heuristik.

## Interaktionen und Darstellungen

Orientierung gaben die [deutsche AhaSlides-Produktseite](https://ahaslides.com/de/mentimeter-alternative-v5/) und der [Folienkatalog](https://ahaslides.com/features/new-slide-types/).

| Erweiterung | Umsetzung in Echo 4 | Beispiel |
| --- | --- | --- |
| 3 · [Paare](https://docs.ahaslides.com/using-slide-types/using-the-match-pairs-slide) | Begriffe mit optionalem Bild und je einem eigenen Ziel. Die Matrix zeigt Verwechslungen. | Länder und Hauptstädte verbinden. Für [Zuordnungen ohne Lösung](https://ahaslides.com/features/matching-poll/) gibt es ein separates Meinungsbild. |
| 4 · [Richtige Reihenfolge](https://docs.ahaslides.com/using-slide-types/using-the-correct-order-slide) | Jedem Schritt wird ein Platz zugewiesen. Echo vergleicht mit einer festgelegten Reihenfolge. | Projektphasen fachlich sortieren. Das Format **Rangfolge** bleibt für persönliche Prioritäten verfügbar. |
| 5 · Kategorien | Jedes Element hat ein Ziel. Mehrere Elemente dürfen dasselbe Ziel haben. | Obst und Gemüse einordnen. Optional mit Teilpunkten. |
| 6 · Frühere Antworten | Platzhalter wie `{{1}}` im Folgetitel und im Abschluss. | Das Gerät setzt die eigene Bewertung in die nächste Frage ein. |
| 7 · Individuelle Abschlussseiten | Abschlusstext je Pfad, Standardtext und freiwilliger Aufruf eines HTTPS-Links. | Bei kritischer Rückmeldung auf eine Sprechstunde verweisen. |
| 8 · Radar | **Skalenmatrix → Radar & Tabelle** für drei bis 16 gleich skalierte Achsen. Gleiche Matrizen lassen sich im lokalen Archiv vergleichen. | Inhalt, Tempo und Praxisbezug vergleichen. Fehlende Werte bleiben offen. |
| 9 · Abbruchanalyse | **Verlauf und mögliche Abbrüche** bei schrittweisen Formularen und Umfragen. | Aufrufe, Weiterklicks, Abschlüsse, leere Wahlfelder, ausgelassene Pfade und offene Schritte vergleichen. Ein offener Tab kann noch antworten. |
| 10 · PDF und PowerPoint | **Werkzeuge → PDF oder PowerPoint importieren**. Auswahl je Seite, Titel und mögliche Lösungen vor Übernahme bearbeiten. | PDF als Bild oder Text. Aus PPTX Text oder erstes Bild übernehmen. Die ersten 50 Seiten werden gelesen, bei großen Plänen gilt die verbleibende Anzahl freier Plätze. |
| 11 · Freihand | Fünf Farben, einzelne Striche zurücknehmen, Moderation und Galerie. | Ideen skizzieren und erst nach Sichtung zeigen. |
| 12 · Glücksrad und Turnier | Zufällige Ziehung mit gleicher Chance oder je Stimme ein Los. Persönliche Turniere mit 2, 4, 8 oder 16 Alternativen. | Option ziehen oder Finalsieger aller Geräte als Balkendiagramm sehen. |
| 13 · Automatische Folgeaktion | Freigabe durch den berechtigten Eigentümer auf dem Teamserver. Auslöser ist das Schließen einer dauerhaften Umfrage. | Ein eingerichteter Empfänger erhält Umfragenummer und Abgabezahl. |
| 14 · Webhook | **Bericht & Export → Webhook und Zustellprotokoll** mit Bestätigung und konfiguriertem HTTPS-Ziel. | Nur gewünschte Kennzahlen auswählen. Zustellstatus einsehen. Die erneute Übergabe identischer, bereits bestätigter Inhalte wird unterdrückt. |

Für die Pfade und Auswertung waren der [Typeform Poll Builder](https://www.typeform.com/try/poll-builder) und die Hilfeseiten zu [Bedingungen](https://help.typeform.com/hc/en-us/articles/360029116392-What-is-branching-logic), [früheren Antworten](https://help.typeform.com/hc/en-us/articles/360052320011-Use-Recall-information-to-reference-form-answers-variables-and-more), [Abschlussseiten](https://help.typeform.com/hc/en-us/articles/360051791392-End-Screens-and-redirects) und [Abbrüchen](https://help.typeform.com/hc/en-us/articles/360050449632-Understand-your-question-by-question-insights) relevant.

## Weitere Änderungen und Grenzen

- Der **Lückentext** erlaubt mehrere Lücken und alternative Schreibweisen. Bei der **Bildmarkierung** kannst du eine Frage mit den Koordinaten der gewählten Stelle vorbereiten. Der Beitrag enthält diese Position als Text.
- Fragen lassen sich im Plan mit der Maus oder über die Tastatur mit den vorhandenen Pfeilen verschieben. Ein eingerichtetes Modell kann zusätzlich einen Fragebogenentwurf zur Prüfung vorschlagen.
- Auf GitHub Pages funktionieren die browserbasierten Funktionen einschließlich Dokumentimport. Für dauerhafte Umfragen, Team-KI und Webhooks ist ein [eigener Server](server/README.md) erforderlich. Der Testempfänger war simuliert.
- Die PPTX-Übernahme unterstützt keine Folienanimationen oder exakte Layoutrekonstruktion. Die Integrationen haben weiterhin die [dokumentierten Voraussetzungen](integrations/README.md). Eine dauerhafte gemeinsame Live-Bearbeitung, automatische CRM-Pflege und geräteübergreifend verifizierte Identitäten gehören nicht zu dieser Version.
