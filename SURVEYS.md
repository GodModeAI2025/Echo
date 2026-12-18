# Befragungen und Übungen in Echo 5

## Neue Formate

Öffne **Alle Formate → Befragung & Auswertung**. Alle drei Varianten sind auch in einer Umfrage verfügbar.

| Format | Eingabe | Auswertung |
| --- | --- | --- |
| Weiterempfehlung (NPS) | Eine ganze Zahl zwischen 0 und 10 | Anteil 9–10 abzüglich Anteil 0–6 in Prozentpunkten, auf ganze Punkte gerundet. 7–8 zählt zur Basis. Ohne Antwort steht ein Strich anstelle einer vermeintlichen Null. |
| Mehrfachmatrix | Mindestens ein Häkchen je Zeile, 2 bis 12 Spalten | Je Zelle Anzahl und Anteil der antwortenden Geräte. Mehrere Häkchen können pro Zeile zu mehr als 100 Prozent führen. |
| Suchauswahl | Filter und Dropdown. Eine Option auswählen. Bis zu 100 Einträge über „Optionen ersetzen“ einfügen. | Häufigkeit für jede Option. Die Suchauswahl ist auch im Kurzformular verfügbar. |

## Schritte, Sprachen und Wertung

1. Öffne **Umfrage** oder **Kurzformular** und aktiviere **Schrittweise mit Bedingungen und Abschluss**. Alternativ öffnet **Werkzeuge → Feedback mit Verzweigungen** einen fertigen Plan.
2. Wähle einen Schritt in der Pfadübersicht. Unter **Antwortpfad** lassen sich maximal zwei Bedingungen mit **UND** oder **ODER** kombinieren. Die Felder beziehen sich nur auf frühere Schritte. Bei fehlender Bezugsantwort trifft die betreffende Bedingung nicht zu. Die Übersicht markiert einige widersprüchliche Regeln und fehlerhafte Bezüge. Mit **Pfad testen** durchläufst du ein Beispiel. **Antwort testen** zeigt die besuchten Schritte und den Abschluss für diese Antwort. Ein einzelner Test deckt nur den durchlaufenen Pfad ab.
3. Eine Mehrfachauswahl kann die Optionen einer späteren Rangfolge, Einfachauswahl, Mehrfachauswahl oder Suchauswahl bestimmen. Wähle **Optionen übernehmen aus**. Nur die vorher markierten Einträge erscheinen. Eine leere Vorauswahl überspringt diesen Schritt. Nach Änderungen an den Quelloptionen die Zuordnung erneut auswählen. Mit **Zurück** geänderte Antworten verwerfen ungültig gewordene Folgewerte.
4. Über **Zur Punktsumme addieren** nimmst du Zahlen, Schätzwerte und Bewertungen in eine Summe auf. Gib unter **Punktsumme & individueller Abschluss** eine Schwelle sowie beide Texte ein. `{{sum}}` zeigt die Summe. Beispiel mit zwei Skalen von 1 bis 5 und Schwelle 7. Bei 3 und 4 erscheint der obere Abschluss. Er hat Vorrang vor den Texten einzelner Schritte. Ohne passende Zahlen gilt der letzte passende Schrittabschluss oder der Standardtext.
5. Aktiviere **Englische Fassung anbieten**. Pflege unter **Englische Texte** die Felder und die Optionsnamen je Zeile in identischer Reihenfolge. In der Teilnahme schaltet **Sprache / Language** zwischen Deutsch und Englisch um. Beide Fassungen verwenden dieselben Antwortkennungen. Fehlende Übersetzungen zeigen den Ausgangstext. Prüfe jede Übersetzung nach Änderungen der Reihenfolge. Die Sprachumschaltung betrifft die schrittweise Befragung und zentrale Navigation. Allgemeine Echo-Hinweise und einzelne Spezialformate bleiben deutsch.

Verwende im Abschluss `{{1}}` für die Antwort aus dem ersten Feld. Beim Verschieben eines Felds aktualisiert Echo die Verweise in beiden Sprachen. Vor dem Löschen musst du die entsprechenden Platzhalter entfernen. **Pfad testen** zeigt auch abweichende Abschlusslinks.

### Freiwillige Rückfrage bei knappen Antworten

Wähle bei **Kurztext** oder **Offene Frage** einer schrittweisen Umfrage **Rückfrage ergänzen**. Echo hängt ein überspringbares Feld mit deutschem und englischem Text an. Bei „Zu kompliziert!“ erscheint die Bitte um ein Beispiel. Das Quellfeld bleibt mit der Rückfrage verknüpft. Die eigene Eingabe wird beim Ausfüllen im Fragetext eingesetzt.

Die Bedingung **höchstens so viele Wörter** zählt Wörter und Zahlen lokal über alle Beiträge dieses Felds. Die Vorgabe von drei Wörtern lässt sich über **Vergleichswert** auf 1 bis 20 ändern. Die Länge ist ein Anhaltspunkt für Klärungsbedarf. Eine inhaltliche Bewertung findet nicht statt. Bei leerer oder längerer Antwort entfällt die Rückfrage. Wird die ursprüngliche Antwort über **Zurück** verlängert, verwirft Echo eine dadurch entfallene Zusatzantwort.

## Mit dem [optionalen Teamserver](server/README.md)

Öffne **Räume & Team** am Echo-Teamserver. Melde dich an, lege einen Bereich an und speichere den Plan. Bei **Als Umfrage öffnen** entsteht eine unabhängige Momentaufnahme. Eine Änderung am Plan lässt eine bestehende Veröffentlichung unberührt. GitHub Pages allein stellt diese Funktionen nicht bereit.

- **Einladungen & Quizversuche** erscheint beim gespeicherten Plan. Eine leere Anzahl erzeugt einen öffentlichen Link. Die Bereichsleitung kann stattdessen 1 bis 500 persönliche Links erstellen und anschließend über **Persönliche Links laden** als Textdatei herunterladen. Jede Zeile ist eine vertrauliche Zugangsberechtigung. Gib sie ausschließlich einzeln weiter. Wer den Link hat, kann das Kontingent nutzen. Ein Link bestätigt keine Personenidentität.
- **Übung**. Auswahlquiz, Textquiz, Paare, Reihenfolge, Kategorien, Lücken und das Bildziel-Quiz werden nach der Abgabe auf dem Server bewertet. Die erste ausgelieferte Aufgabenfassung enthält keine Lösungsschlüssel. Bei 1 bis 10 Versuchen zeigt Echo Punkte nach jedem Versuch und Lösungen nach dem letzten zulässigen Versuch. Es zählt die letzte Abgabe. Zeitbonus und gemeinsame Wettkampfwertung sind deaktiviert. Ohne Einladungen gilt die Begrenzung pro Tab und ist durch einen neuen Tab umgehbar. Audioquiz, Videoquiz, Bilderrätsel, Escape Room, Schatzsuche und eine Live-Bestenliste erfordern den moderierten Modus.
- **Frist, Kontingent & Zwischenstand** erscheint nach der Veröffentlichung für die Bereichsleitung. Die Uhrzeit wird in der Ortszeit des Geräts gewählt und als absoluter Zeitpunkt gespeichert. Der Server prüft jede Abgabe und schließt bei erreichter Grenze. Auch ein Leerlauf ohne Zugriffe wird ungefähr alle 30 Sekunden geprüft. Eine erhöhte Grenze erfordert zusätzlich **Wieder öffnen**. Das Kontingent zählt Abschlüsse, keine Einzelversuche. Bei ausgeschöpftem Kontingent sind auch weitere Quizversuche gesperrt.
- **Zwischenstand ausdrücklich einreichen**. Diese freiwillige Funktion kann die Leitung bei mindestens zwei Folien erlauben. Die Bestätigung übermittelt alle bis zur ersten unvollständigen Folie vollständig beantworteten Folien an den Arbeitsbereich. Der JSON-Download listet Zwischenstände separat. Diagramme zählen nur Abschlüsse. Die endgültige Abgabe mit derselben Teilnahme- oder Einladungserkennung ersetzt den Zwischenstand.
- **Später fortsetzen** speichert auf Wunsch Gerätekennung und Antworten als lokalen Browserentwurf. Beim nächsten Aufruf im selben Browser wieder **Entwurf fortsetzen** wählen. Änderungen erfordern erneutes Speichern. Der Entwurf wird beim erfolgreichen Abschluss, auf Wunsch oder beim nächsten Öffnen nach sieben Tagen entfernt. Keine automatische Übermittlung des Entwurfs an die Leitung. Auf gemeinsam genutzten Geräten auf lokale Speicherung verzichten.
- **Webhook bei niedriger Bewertung** setzt ein eingerichtetes und für den Eigentümer freigegebenes Ziel voraus. Als Auslöser eignen sich einzelne Skalen-, Bewertungs- oder NPS-Folien. Übertragen werden ausschließlich Ereignistyp, Umfragenummer, Fragennummer und Anzahl passender Abschlüsse. Gleiche bereits erfolgreich übermittelte Ereignisse werden dedupliziert. Der Empfänger kann bei kleinen Gruppen unter Umständen Rückschlüsse auf einzelne Bewertungen ziehen.
- Zwischenstände, Abgaben, persönliche Zugangslinks und Versuchsstände bleiben bis zur Löschung der Serverumfrage gespeichert. Eine Sperrung schließt die Teilnahme. Bei **Löschen** entfernt der Server auch die abhängigen Daten. Planfassungen und bereits heruntergeladene Kopien bleiben separat erhalten.

### Mehrere Tabs und Versuchsgrenzen

Nach Verbrauch einer Einladung zeigt der Link an, dass die Teilnahme beendet ist. Wenn dieselbe Einladung in mehreren Tabs geöffnet ist und eine Abgabe eingeht, muss der andere Tab vor einem erneuten Versuch den aktuellen Stand laden. Dadurch verbraucht eine unbeabsichtigte zweite Abgabe aus diesem Tab keinen weiteren Versuch. Bereits übermittelte Antworten erscheinen beim erneuten Öffnen des Links nicht.

Das Kontingent zählt die erste Quizabgabe je Einladung oder Tab. Mit Erreichen des Kontingents oder der Frist schließt die Umfrage für alle, auch wenn einzelne Personen noch Versuche übrig haben. Für Übungen mit mehreren Versuchen empfiehlt sich eine Frist ohne zusätzliches Abschlusslimit.

## Tests

`node --test tests/survey5.test.mjs` prüft Modell, Punkte, Zweifachregeln, eingeschränkte Optionen, Lösungen, Versuche, Einladungslinks, Zwischenstände, Fristen, Kontingente und einen simulierten Webhook. `node tests/survey5.browser.cjs` prüft den Editor und die Formularteilnahme unter Chromium. Voraussetzungen stehen in [TESTS.md](TESTS.md).
