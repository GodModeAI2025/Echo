# Echo 5

**[Echo öffnen](https://godmodeai2025.github.io/Echo/)** · [Alle 34 Formate](#die-34-formate) · [Schnellstart](START-HIER.txt)

**Ein QR-Code für die ganze Veranstaltung.** Kombiniere 34 Frage- und Folienformate, sammle Ideen und moderiere ein Live-Quiz. Echo läuft als [einzelne HTML-Datei](index.html). Der Browser der Moderation zählt die Antworten. Alle anderen öffnen dieselbe Datei über einen gemeinsamen Link.

**[Datenflüsse und Serverstandorte](https://godmodeai2025.github.io/Echo/#datenfluesse)** · Diesen Hinweis kannst du vor der Veranstaltung teilen. Er öffnet die Datenschutzerklärung ohne Raumbeitritt. Beim Öffnen des Teilnahmelinks baut Echo die Verbindung automatisch auf, auch vor der Eingabe eines Zugangscodes. Für die Verbindungsdienste ist keine ausschließliche Verarbeitung in der EU zugesichert.

**Deutsch / English** · Mit **DE / EN** wechselst du auch während einer Sitzung die Sprache. Jeder Tab merkt sich die Auswahl für die laufende Browsersitzung. Leitung, Bühne und Publikum können unterschiedliche Sprachen verwenden. Die Inhalte einer Veranstaltung bleiben in der eingegebenen Sprache. Für zweisprachige [Befragungen](SURVEYS.md) kannst du eigene Übersetzungen hinterlegen.

**Wo gebe ich Textbeiträge frei?** Wähle im Leitungsfenster oben **Freigaben (Anzahl)**. Dort kannst du auch im Fokusmodus Fragen, Kommentare und Folienantworten freigeben oder ablehnen. Auf der öffentlichen Bühne bleiben ungeprüfte Inhalte verborgen. [Anleitung mit Bildschirmfoto](ECHO-5.md)

[Neu in Echo 5](ECHO-5.md) · [Quiz und Zeichnen](PLAY.md) · [Befragungen](SURVEYS.md) · [Dauerhafte Veranstaltungen](server/EVENTS.md)

Vergleiche aus früheren Versionen und technische Dokumentation · [AhaSlides & Typeform](VERGLEICH.md) · [Vergleich mit Slido](SLIDO-VERGLEICH.md) · [Architektur und Datenflüsse](ARCHITEKTUR.md) · [Offline-Dokumentation](ARCHITEKTUR.html) · [Testbericht](TESTS.md)

![Echo mit Fragenplan, Skala und drei Arten der Durchführung](Echo-Vorschau.png)

## Publikumsfragen sammeln und zusammenführen

1. Wähle **Nur Q&A** für eine Fragerunde oder lass **Fragen & Ideen** parallel zur Präsentation aktiv. Unter **Fragerunde** wählst du Freigabe, Wortfilter, freiwillige öffentliche Namen, Kommentare, Zugangscode und die Anzahl der Fragen auf der Bühne.
2. Starte die Sitzung, öffne die Bühne und teile ausschließlich dieses Fenster. Über den QR-Code können Gäste Fragen stellen. Beim Schreiben schlägt Echo ähnliche öffentliche Fragen vor. Mit **Unterstützen** stimmt ein Gast für einen Beitrag. Er kann die Unterstützung zurücknehmen.
3. Öffne **Freigaben** oder unter **Q&A** den privaten Posteingang. Entscheide über **Freigeben** und **Ablehnen**. Bei direkter Freigabe hält der aktivierte Wortfilter auffällige Einsendungen zur Prüfung zurück. Wortfilter können Begriffe übersehen und unverdächtige Inhalte markieren.
4. Wähle an der gewünschten Hauptfrage **Ähnliche Frage bündeln** oder **Zusammenführen**. Vergleiche beide Formulierungen und die Vorschau der gemeinsamen Stimmenzahl. Bestätige erst danach. Mit **Fragen trennen** kannst du das letzte Bündeln dieser Gruppe in der laufenden Sitzung zurücknehmen.
5. Hebe bei Bedarf eine Frage hervor oder markiere sie als beantwortet. Die Bühne zeigt alle, die ersten fünf oder die ersten zehn Fragen. Die Gäste können weiterhin die vollständige öffentliche Liste durchsehen.

**Beispiel mit Überschneidung**. Zwölf Tabs haben Frage A unterstützt, neun Frage B und fünf davon beide. Nach dem Zusammenführen zählt Echo **16** Unterstützungen. Es gilt eine Stimme je Tab-Kennung. Ein weiterer Tab kann eine neue Kennung erhalten. Die Autoren können ihre eigene Frage nicht zusätzlich unterstützen. Frühere Unterstützungen eines jetzt beteiligten Autors bleiben erhalten und können zurückgenommen werden.

Die Hauptfrage bestimmt den öffentlichen Wortlaut, Namen und Freigabestatus. Die zweite Formulierung bleibt nur für die Moderation sichtbar. Antworten und Kommentare bleiben erhalten. Ungeprüfte Kommentare bleiben zurückgehalten. Bei der Sortierung steht eine Hervorhebung an erster Stelle. Danach folgen offene vor beantworteten Fragen, anschließend mehr Stimmen und bei Gleichstand die neuere Hauptfrage.

![Freigaben mit einem offenen Beitrag in der Leitung](Echo-Freigaben.png)

## Von der Publikumsfrage zur Maßnahme

**Fragen trennen.** Echo stellt die beiden letzten Teilgruppen samt Freigabestatus der zweiten Frage und den jeweiligen Kommentaren wieder her. Auch mehrfach gebündelte Gruppen kannst du schrittweise auflösen. Eine nach dem Bündeln zurückgenommene Stimme bleibt zurückgenommen. Neue Stimmen und Kommentare zur gesamten Gruppe bleiben bei der Hauptfrage. Echo zeigt einen Hinweis zur Anzahl solcher Stimmen. Im Ideenboard, beim offenen Austausch und auf der Q&A-Folie findest du **Gruppe trennen** bei der Beitragsprüfung.

**Nachfrage starten.** Wähle im Q&A-Bereich einer moderierten Sitzung bei einer freigegebenen Frage **Nachfrage starten**. Das funktioniert auch im Modus **Nur Q&A**. Die Moderation sieht zuerst den Entwurf. Nach Übernahme wechselt die Sitzung zur Nachfrage. Die Gäste bleiben im selben Raum. Die nächste vorbereitete Frage rückt um eine Position nach hinten. Ein laufendes Quiz muss zuerst aufgelöst werden.

**Feedback vorbereiten.** Unter **Werkzeuge → Feedback mit Verzweigungen** erhältst du dieselbe Vorlage. Eine niedrige Bewertung führt zur Frage nach Hindernissen, eine mittlere zur Frage nach Verbesserungen, eine hohe zur Frage nach guten Beispielen. In Umfragen und Kurzformularen schaltest du mit **Schrittweise mit Bedingungen und Abschluss** eigene Pfade ein.

![Vorschau einer Antwort mit einem von fünf Punkten und der passenden Folgefrage](Echo-Feedback.png)

1. Öffne ein Feld und wähle unter **Antwortpfad** eine frühere Eingabe, einen Vergleich und einen Wert. Bedingungen verweisen nur auf vorherige Felder. Bei Mehrfachauswahl eignet sich **enthält** für einzelne Optionen.
2. Im passenden Titel oder Abschluss zeigt `{{1}}` die erste eigene Antwort. Auf der Bühne bleibt die Vorlage ohne persönliche Ersetzung. Der letzte erreichte Schritt mit Abschlusstext bestimmt die Dankesseite. Ein optionaler HTTPS-Link öffnet sich erst nach einem Klick. Die Texte und Ziele aller Pfade sind im Fragebogen enthalten. Verwende dort keine vertraulichen Informationen.
3. Über **Zurück** lässt sich eine Eingabe korrigieren. Echo verwirft Antworten aus entfallenen Pfaden. Die Abgabe erfolgt am Ende. **Verlauf und mögliche Abbrüche** zeigt pro Schritt die Anzahl der Aufrufe je Tab, Weiterklicks, Abschlüsse, leeren Wahlfelder, bedingten Auslassungen und letzten offenen Schritte. Laufende Eingaben können unter offen erscheinen. Vor der Abgabe werden hierfür nur Navigationsereignisse übermittelt.
4. Gib Textantworten in der Beitragsprüfung frei. Unter **Auswertung** gruppiert Echo ähnliche Rückmeldungen je Feld und sortiert sie nach der Zahl der beteiligten Tabs. Öffne die Beispiele, prüfe die Vorschläge und bearbeite den Wortlaut. Für den Download der Maßnahmenliste muss vorab die Textübernahme aktiviert sein. Die Ähnlichkeitsschätzung arbeitet lokal.

## PDF und PowerPoint übernehmen

Öffne **Werkzeuge → PDF oder PowerPoint importieren** und wähle eine lokale PDF- oder PPTX-Datei bis 24 MB. Echo liest die ersten 50 Seiten. Die Vorschau erlaubt Auswahl, Korrektur und Übernahme als Bild, Text, Auswahlfrage oder Quiz. Antwortzeilen wie `A) Berlin` oder `* B) Rom` erkennt Echo als Optionen, das Sternchen markiert eine mögliche Lösung. Prüfe jede Lösung. Übernommene Folien werden angehängt. Der Plan fasst insgesamt 50 Einträge. Ziehe Fragen im Plan mit der Maus oder nutze die Pfeile.

PDF-Seiten werden als gerenderte Bilder oder extrahierter Text übernommen. Bei PPTX berücksichtigt Echo die Folienreihenfolge und extrahiert Text oder das erste unterstützte Bild. Für ein möglichst originalgetreues Layout exportiere in PowerPoint vorher als PDF. Animationen, Makros und OCR gehören nicht zum Import. Die Datei wird im Browser verarbeitet. Der Import braucht die mitgelieferten [Lesemodule](vendor/README.md) über HTTPS oder einen lokalen Webserver. Ein importierter Plan kann groß sein und enthält die übernommenen Inhalte.

## Weitere Werkzeuge

- **Mitmoderation** erzeugt im Q&A-Bereich einen geheimen Link. Mitmoderierende können auch ungeprüfte Fragen und Kommentare lesen, Beiträge verwalten und Themen, Reihenfolge und Freigabemodus beeinflussen. Sie erhalten keine Tab-Kennungen, Wählerlisten oder Formularantworten. **Zugang widerrufen** beendet alle Mitmoderationen und entwertet den Link.
- **Themen & Stimmung** schlägt zu freigegebenen Fragen und Ideen Themen und eine grobe Stimmung vor. Prüfe beides vor der Übernahme. Die Einschätzung verwendet lokal Wörter, keine belastbare Messung der Stimmung im Raum. Der optionale Teamserver kann ein Modell für Themen und Quizvorschläge aufrufen.
- **Design** stellt Titel, Schrift, eigene Akzentfarbe, vier Farbvorlagen und Logo für die Sitzung ein. **Werkzeuge** exportiert oder lädt einen Plan einschließlich Lösungen. Gib Pläne nur an berechtigte Personen weiter.
- **Räume & Team** öffnet eine Kopie des Plans pro Tab. Starte jeden Raum separat. Suche in einem weiteren Vorbereitungstab aktive Räume desselben Browserprofils und teile den gemeinsamen Link oder QR-Code für bis zu zehn Räume. Er enthält eine feste Auswahl. Die Räume haben unabhängige Stimmen und Moderationen.
- **Auswertung → Bericht & Export** bietet auswählbare Inhalte, Excel, Google Sheets, JSON und Diagramme als PNG oder für die Zwischenablage. Der Anteil aktiver Tabs zählt einmalig verbundene Tabs mit Beitrag, Kommentar, Unterstützung, Reaktion oder Abstimmung. Audio fließt nicht in diese Quote ein. Das lokale Archiv vergleicht mehrere gespeicherte Sitzungen mit Beteiligungsdaten.
- **Optionale Dienste**. [Teamserver und SSO-Proxy](server/README.md) ermöglichen gemeinsame Planfassungen, Vorabfragen und länger laufende Umfragen. [Präsentations- und Konferenzbausteine](integrations/README.md) benötigen Installation, Registrierung oder eine eigene Client-ID. Auf GitHub Pages laufen die browserbasierten Funktionen ohne diesen Server.

## In fünf Schritten zur ersten Sitzung

1. **Bereitstellen** – Lege `index.html` unter einer gemeinsamen HTTPS-Adresse ab. Zum Ausprobieren am eigenen Rechner kannst du die Datei direkt öffnen. Ein QR-Code zu `file://` oder `localhost` führt auf anderen Geräten nicht zum Rechner der Moderation.
2. **Vorbereiten** – Klicke auf eine Frage, um sie zu bearbeiten. Nutze **Frage hinzufügen** für die sieben Basisformate oder **Alle 34 Formate** für die vollständige Auswahl mit individuellen Ansichten und Vorschau. Über **Im erweiterten Editor öffnen** übernimmst du eine Basisfrage samt Eingaben. Über die Pfeile änderst du die Reihenfolge. **Live → Beispieldaten ansehen** erlaubt eine Vorschau. Die echte Sitzung beginnt bei Frage 1 mit leeren Ergebnissen.
3. **Durchführen** – Wähle den Ablauf und prüfe **Anzeige und Datenschutz**. Klicke auf **Sitzung starten**. Öffne mit **Bühne öffnen** das öffentliche Fenster. **Teile mit dem Publikum nur dieses Fenster.** Der Arbeitstab enthält auch den privaten Posteingang und die Auswertung.
4. **Teilnehmen** – Alle scannen denselben QR-Code einmal oder öffnen den kopierten Link. Niemand muss einen Code zurückscannen. Lass den Arbeitstab während der gesamten Sitzung geöffnet. Wiederholtes Laden dieses Tabs beendet die laufende Erhebung.
5. **Auswerten** – Prüfe die noch offenen Beiträge. Wähle **Beenden** und sichere die Ergebnisse als CSV, JSON oder über **PDF / Druck**. Export ist auch bei ausgeschaltetem Archiv möglich.

## Welcher Ablauf passt?

| Modus | Vorgehen |
| --- | --- |
| **Moderiert** | Alle sehen gleichzeitig die aktive Frage. Du kannst schließen, wieder öffnen, Zwischenergebnisse verdecken oder zeigen und zur nächsten Frage wechseln. Nach der letzten vorbereiteten Frage lässt sich spontan eine weitere ergänzen. |
| **Eigenes Tempo** | Jedes Gerät wechselt selbst mit **Zurück** und **Weiter**. Über **Ergebnisse von** bestimmst du die dargestellte Frage. Schließen sperrt nur diese Frage. **Vollständig** zählt Tabs mit einer Abgabe für jede Frage. Dieser Modus nutzt WebRTC und unterstützt alle Formate außer Quiz und Bestenliste. |
| **Nur Q&A** | Alle landen direkt bei **Fragen & Ideen**. Du brauchst keine Abstimmungsfrage. Im Bereich **Q&A** moderierst du die Beiträge, während die Bühne die veröffentlichte Liste zeigt. |

Mit **Fragen & Ideen** kannst du Q&A auch zusätzlich zu den ersten beiden Abläufen öffnen. Die vier Vorlagen **Workshop**, **Feedback**, **Wissensquiz** und **7 Basisformate** ersetzen nach Rückfrage den aktuellen Plan. **Entwurf speichern** legt einen bearbeitbaren Plan im aktuellen Browser ab. Ein neuer Entwurf ersetzt den bisherigen. Du kannst bis zu 50 Fragen oder Folien vorbereiten. Echo übernimmt auch ältere Entwürfe mit einer Liste von Fragen oder Folien.

## Die 34 Formate

| Format | Eingabe oder Interaktion | Anzeige |
| --- | --- | --- |
| Weiterempfehlung (NPS) | 0 bis 10 | Anteil 9–10 abzüglich Anteil 0–6 in Prozentpunkten |
| Mehrfachmatrix | Mehrere Häkchen je Zeile | Anzahlen und Anteile pro Zelle |
| Suchauswahl | Bis zu 100 Einträge durchsuchen und einen auswählen | Häufigkeiten |
| Skala 1–5 | Eine Zahl antippen, optional per Ton senden | 3D-Säulen, Balken oder Punkte und Mittelwert |
| Bewertung | Sterne, Emojis oder Zahlen im gewählten Bereich | Balken, Säulen, Kreis, Ring oder Punkte |
| Einfachauswahl | Eine Text- oder Bildoption, bei bis zu fünf Optionen auch per Ton | Fünf Diagrammtypen, Anzahl oder Prozent, optionale Lösung |
| Mehrfachauswahl | Mehrere Optionen mit optionaler Obergrenze | Wie Einfachauswahl, zusätzlich Auswertung von Mehrfachnennungen |
| Skalenmatrix | Mehrere Aussagen einzeln bewerten, optional überspringen | Mittelwert, Verteilung oder Radar mit Tabelle (3 bis 16 Achsen) |
| Wortwolke | Einen oder mehrere Begriffe eintragen | Gewichtete Wortwolke, Balken oder Liste |
| Offene Frage | Textbeiträge schreiben, in einer zweiten Phase bewerten | Sprechblasen, mitlaufendes Raster, Liste oder Fokus |
| Ideenboard | Vorschläge sammeln und mit Emojis bewerten | Pinnwand, Liste oder Fokus |
| Fragen & Antworten | Fragen einreichen und hochstimmen | Moderation, Antworten, Themen, Sortierung und Fokus |
| Rangfolge | Favoriten in der gewünschten Reihenfolge antippen | Rangliste mit Punkten und mittlerem Platz oder Balken |
| 100 Punkte | Exakt 100 Punkte verteilen | Mittlere Punkte je Option als Balken, Ring, Kreis oder Punkte |
| 2 × 2-Matrix | Je Eintrag einen Punkt auf zwei Achsen setzen | Mittelwerte oder Einzelpunkte, optional mit Hintergrundbild |
| Zahl schätzen | Zahl im vorgegebenen Bereich eingeben | Histogramm oder Einzelpunkte, Median, Mittelwert und optionale Auflösung |
| Bild markieren | Auf eine Stelle im Bild tippen | Markierungen oder Dichtekarte, optional mit Zielbereich und Trefferzahl |
| Kurzformular | Text, E-Mail, Datum, Telefon, Zahl, Einzel- oder Mehrfachauswahl | Nur Rücklauf auf der Bühne, Einzelangaben nur nach Aktivierung in CSV und JSON |
| Umfrage | Mehrere unterschiedliche Pflicht- oder Wahlfragen im eigenen Tempo gemeinsam absenden | Ergebnisse einzeln auswählen |
| Quiz mit Auswahl | Eine richtige Option oder alle richtigen Optionen auswählen | Countdown, Auflösung, Punkte und Zwischenstand |
| Quiz mit Texteingabe | Freie Antwort, mehrere Schreibweisen als Lösung möglich | Liste, Wortwolke oder Sprechblasen und Punkte |
| Paare zuordnen | Begriffe oder Bilder mit je einem eindeutigen Ziel verbinden | Zuordnungsmatrix mit häufigster Verwechslung |
| Richtige Reihenfolge | Jedem Schritt eine Position zuweisen | Positionsmatrix und Musterfolge |
| Kategorien | Mehrere Begriffe demselben Ziel zuweisen | Verteilung je Kategorie und korrekte Zuordnung |
| Lückentext | Für jede Lücke mit drei Unterstrichen einen Text eingeben | Anzahl richtiger Antworten je Lücke, alternative Schreibweisen mit `\|` |
| Zuordnung als Umfrage | Ein Ziel je Eintrag wählen, auch mehrfach | Matrix aller Zuordnungen ohne Benotung |
| Freihandzeichnung | Mit Maus, Finger oder Stift skizzieren, einzelne Striche zurücknehmen | Moderierte Galerie |
| Glücksrad | Tipp abgeben und die Moderation ziehen lassen | Gleiche Chancen oder eine Gewinnchance je Stimme, Ziehung schließt die Runde |
| Turnier | 2, 4, 8 oder 16 Alternativen in persönlichen Duellen auswählen | Anzahl der Finalsiege je Alternative |
| Bestenliste | Punkte aller bisherigen Quizrunden | Podest oder Liste |
| Anleitung | Teilnahmehinweise lesen und reagieren | Teilnahmehinweise und Reaktionen |
| Text | Mit einem Emoji reagieren | Absatz, Aufzählung, Zitat, große Zahl oder Zeitstrahl |
| Bild | Mit einem Emoji reagieren | Bild und Reaktionen |
| Video | Video selbst laden und reagieren | YouTube, Vimeo oder direkt abspielbare HTTPS-Videodatei |

![Ausschnitt aus der Auswahl der 34 Formate](Echo-Formate.png)

Die Galerie bietet je nach Format eine oder mehrere Ergebnisansichten. Insgesamt ergeben sich 77 Kombinationen aus Format und Ansicht. Wechsle im Live-Bereich beispielsweise von der Verteilung zum Mittelwert oder von einer Liste zur Wortwolke. Bei Mehrfachauswahl beziehen sich Balken und Säulen in Prozent auf die abgegebenen Stimmzettel. Kreis und Ring zeigen den Anteil an allen Nennungen.

**Erweiterte Quizfragen** erlauben mehrere richtige Optionen oder alternative Schreibweisen einer Textlösung. Ohne Zeitbonus gibt es einen Punkt je Treffer. Mit Zeitbonus und aktivem Countdown gibt es je nach Eingangszeit 500 bis 1.000 Punkte. Das Zeitlimit 0 schaltet den Countdown aus. Die Bestenliste fasst die aufgelösten Runden zusammen. Verwende innerhalb eines Wettbewerbs dieselbe Wertung.

**Zwei Arten von Q&A** stehen zur Auswahl. Die Folie **Fragen & Antworten** sammelt Beiträge zu einem einzelnen Thema. **Fragen & Ideen** begleitet die gesamte Sitzung. Die Folie **Umfrage** fasst mehrere Felder zu einer gemeinsamen Abgabe zusammen. Im Modus **Eigenes Tempo** blättert dagegen jedes Gerät selbst durch den gesamten Plan.

**Medien** werden auf unterschiedliche Weise geladen. Echo verkleinert Bilder lokal und überträgt sie mit der Folie. Erst mit **Video laden** kontaktiert das jeweilige Gerät den externen Anbieter. Dieser erhält Verbindungsdaten. Ob sich ein Video einbetten lässt, hängt von seiner Freigabe und dem Browser ab.

Die vier neuen Quizformate unterstützen Teilpunkte. Ohne Zeitbonus zählt bei aktiven Teilpunkten jeder richtige Eintrag einen Punkt. Bei ausgeschalteten Teilpunkten zählt die vollständig richtige Lösung einen Punkt. Der optionale Zeitbonus skaliert auf maximal 1.000 Punkte pro Aufgabe. Die Trefferquote umfasst vollständig gelöste Aufgaben. Lösungen bleiben bis zur Auflösung bei der Moderation.

Freigegebene Skizzen folgen beim Archivieren der Einstellung für Textbeiträge. Über **Frage zur Markierung stellen** lässt sich eine Bildposition als Prozentangabe in eine Publikumsfrage übernehmen. Das Archiv vergleicht wiederholt verwendete Skalenmatrizen bei identischer Frage, Achsenfolge und Skala. Fehlt für eine Achse ein Wert, bleibt die Stelle im Radar offen.

## Die sieben Basisformate im Schnelleditor

| Format | Abgabe | Ergebnis |
| --- | --- | --- |
| Skala | 1–5 oder 1–10, frei beschriftbare Endpunkte | Mittelwert, Anzahl und Prozent je Wert. Bei 1–5 animierte Three.js-Säulen. |
| Einfachauswahl | Genau eine von zwei bis acht Optionen | Stimmen und Anteil je Option |
| Mehrfachauswahl | Eine oder mehrere unterschiedliche Optionen | Anteil der Abstimmenden pro Option. Insgesamt sind mehr als 100 % möglich. |
| Ranking | Alle Optionen mit Pfeilen sortieren, wichtigste zuerst | Bei `N` Optionen zählt der erste Platz `N` Punkte, der letzte einen Punkt. Angezeigt wird der Durchschnitt pro Stimmzettel. |
| Wortwolke | Ein Begriff oder eine Wortgruppe bis 32 Zeichen | Freigegebene Begriffe, zusammengefasst nach Schreibweise ohne Beachtung der Groß- und Kleinschreibung |
| Freitext | Bis zu 280 Zeichen | Freigegebene Beiträge als Textliste |
| Quiz | Eine Antwort, wahlweise 10, 20, 30, 60, 120 Sekunden oder ohne Zeitlimit | Ein Punkt je richtiger Antwort. Gleichstände teilen sich den Rang. |

Pro Tab und Frage gilt die letzte gültige Antwort. **Beim Quiz gilt die erste.** Wähle beim Erstellen die richtige Option über den Kreis links aus. Nach **Quiz starten** sehen alle die Frage. Der Countdown sperrt die Eingabe automatisch. Du kannst auch manuell schließen. **Auflösen** zeigt die Lösung und aktualisiert die Punkte. **Rangliste** zeigt die Gastnamen und Gesamtpunkte der aufgelösten Quizfragen. Beim Wechsel zur nächsten Frage bleibt die Wertung erhalten.

## Beiträge moderieren

Öffne **Freigaben** oben im Leitungstab für sämtliche noch offenen Beiträge. Prüfe vor dem Beenden, ob der Zähler auf null steht. Bei Q&A sehen Gäste ihren Status unter **Meine Beiträge**. Bei einer offenen Folienantwort steht der Status an der Eingabe.

- **Wortwolke und Freitext** – Wähle **Beiträge prüfen**. Erst nach Freigabe erscheint der Wortlaut. Wird ein freigegebener Beitrag geändert, muss die neue Fassung erneut geprüft werden. Über **Auswertung** kannst du während der Sitzung auch frühere Runden bearbeiten.
- **Q&A** – Öffne den Posteingang und wähle **Freigeben** oder **Ablehnen**. Freigegebene Beiträge lassen sich hervorheben, beantworten, als beantwortet markieren oder entfernen. **Antworten** ermöglicht auch die Vergabe eines Themas. Die Themenfilter betreffen nur die eigene Ansicht. Auf der Bühne gilt die gewählte Begrenzung auf alle, fünf oder zehn Fragen.
- **Unterstützung** – Andere Teilnehmende können einen Beitrag einmal unterstützen und die Unterstützung zurücknehmen. Hervorgehobene Beiträge stehen oben. Danach stehen offene Fragen vor beantworteten, innerhalb der Gruppen entscheidet die Unterstützung. **Eingang pausieren** stoppt neue Beiträge. Bis zu zehn Einreichungen pro Tab und 500 je Sitzung sind vorgesehen.
- **Bühne** – Mit **Auf Bühne zeigen** wechselst du von der Abstimmung zu Q&A. **Abstimmung zeigen** oder der Wechsel zu **Live** bringt die Frage zurück. Die Fokusansicht im Arbeitstab vergrößert die Darstellung. Für die öffentliche Präsentation ist das eigene Bühnenfenster vorgesehen.

Auf den einzelnen Folien **Fragen & Antworten**, **Ideenboard** und **Offene Frage** kannst du freigegebene Beiträge über **Beiträge prüfen** zusammenführen. Wähle unter der Hauptfrage eine zweite aus. Bei unterschiedlichen Emoji-Reaktionen desselben Tabs hat die Reaktion an der Hauptfrage Vorrang. Kommentare, Mitmoderation und die Top-Ansicht gehören zur sitzungsweiten Fragerunde.

## Welche Daten sehen und behalten die Geräte?

Die Moderation entscheidet vor dem Start unter **Anzeige und Datenschutz**, ob sichtbare Ergebnisse nach eigener Abgabe auch auf den Handys erscheinen und ob freigegebene Beiträge im Wortlaut in Auswertung, Archiv und Exporte eingehen. Ein dritter Schalter steuert ausdrücklich die Einzelangaben aus Kurzformularen. Diese Optionen sind anfangs ausgeschaltet. Auf der Bühne erscheint bei einem Kurzformular immer nur der Rücklauf. Ohne Übernahme lassen sich die Einzelangaben nach Sitzungsende nicht aus dem Bericht zurückholen. Ein nachträgliches Verdecken oder Entfernen kann bereits gelesene Inhalte, frühere Downloads und Bildschirmfotos nicht zurückholen.

Der gesonderte Excel-Export je Tab ist ebenfalls standardmäßig aus. Aktivierst du ihn vor dem Start, erscheinen die Antworten zu geeigneten Fragen unter fortlaufenden Tab-Nummern. Er enthält keine Q&A-Beiträge, offenen Texte, Textquizze, Kurzformulare oder Umfragefolien. Solche Nummern sind Pseudonyme. Informiere die Gruppe vorab. Der Export ist nur im aktuellen Moderationstab möglich.

Serverumfragen haben eine andere Aufbewahrung. Sie speichern alle abgeschickten Antworten im gewählten Team-Arbeitsbereich bis zur Löschung. Die folgende Übersicht betrifft den Live-Betrieb.

| Ort | Inhalt |
| --- | --- |
| Arbeitsspeicher der Moderation | Plan, Tab-Kennungen, eingegangene Antworten, Freigaben, Quizpunkte und Q&A. Ein Neuladen beendet die Sitzung. |
| Handy | Pro Raum eine zufällige Kennung in `sessionStorage`, soweit verfügbar. Damit kann Echo nach einem Neuladen im selben Tab die eigene Antwort zuordnen. |
| IndexedDB im Browser der Moderation | Ein Entwurf auf ausdrücklichen Wunsch. Die unabhängige Option **Ergebnisse lokal speichern** legt zusammengefasste Berichte an. Die Speicherung ist anfangs ausgeschaltet. |
| Berichte und Dateien | Fragetexte, Optionen, Zeitpunkte und Summen. Je nach Format auch Bilder, Markierungen, Schätzwerte und bei aktivierter Formularübernahme die einzelnen Eingaben in CSV, JSON und dem lokalen Bericht. Bei aktivierter Textübernahme zusätzlich freigegebene Begriffe, Freitexte, Q&A-Beiträge, Themen und Antworten der Moderation. Echo fügt keine Tab-IDs, Quiznamen, personenbezogenen Ranglisten oder Tonaufnahmen hinzu. Freitext und Formularfelder können persönliche Daten enthalten. |

**Auswertung → Lokales Archiv** öffnet die gespeicherten Berichte. Du kannst sie einzeln exportieren oder löschen. Einschalten während der Sitzung erfasst auch bisherige Runden. Ausschalten beendet weitere Aktualisierungen und lässt bestehende Kopien erhalten. Das Archiv stellt keine Live-Verbindung wieder her. Andere Seiten unter derselben Web-Origin können grundsätzlich auf denselben Browserspeicher zugreifen. Beim Löschen der Websitedaten oder Schließen privater Browsersitzungen können Daten verloren gehen.

- **CSV** ist für Tabellenkalkulationen gedacht. Die Datei enthält Zeilen je Option, Skalenwert oder freigegebenem Text sowie Zusammenfassungen. UTF-8 mit BOM, Semikolon als Trennzeichen und Dezimalkomma. Ein Apostroph entschärft typische Formelanfänge. Bei Kurzformularen ordnet die Spalte „Option Nr.“ die einzelnen Felder einer Einsendung zu.
- **JSON** bildet jede Runde mit ihren typspezifischen Ergebnissen ab. Ein Beispiel steht in der [Architektur](ARCHITEKTUR.md). Frühere 5er-Entwürfe und Berichte bleiben lesbar.
- **PDF / Druck** öffnet den Druckdialog des Browsers für die aktuelle Auswertung. Dort kannst du abhängig vom Betriebssystem „Als PDF speichern“ wählen.

## Wenn die Direktverbindung fehlt

Für den Verbindungsaufbau verwendet Echo die öffentliche [PeerJS Cloud](https://peerjs.com/) und Google STUN. Diese Dienste erhalten Verbindungsdaten wie IP-Adressen. Fragen und Antworten laufen nach Verbindungsaufbau über verschlüsselte WebRTC-Datenkanäle direkt zwischen den Browsern. Echo konfiguriert keinen TURN-Relayserver. Ein gemeinsames WLAN ist hilfreich, garantiert aber keine Verbindung. Geräteisolation, Firewalls oder VPNs können direkte Verbindungen verhindern.

Im selben Raum ist **Audio** zusätzlich für moderierte 5er-Skalen und Einfachauswahl mit bis zu fünf Optionen verfügbar. Aktiviere am Gastgebergerät **Mikrofon starten** und erlaube den Zugriff. Auf dem Handy öffnest du **Per Ton abstimmen**. Ohne WebRTC liest du die Frage auf der Bühne ab und gibst die angezeigte Fragenummer ein. Trenne Kopfhörer, sende einzeln und prüfe die vierstellige Empfangskennung auf der Bühne. Bei einer inkompatiblen Folgefrage stoppt Echo das Mikrofon. Starte es bei Bedarf erneut.

Die hörbaren Töne sind unverschlüsselt, nachahmbar und störanfällig. Mit dem Einladungslink und gegebenenfalls dem separat übermittelten Zugangscode kann man teilnehmen. Zugangscode und tabweiser Export deaktivieren den Ton. Neue Tabs oder Geräte können neue Kennungen erhalten. Echo eignet sich für informelle Umfragen. Für rechtsverbindliche Wahlen oder sensible personenbezogene Daten fehlen Identitätsprüfung und belastbare Geheimhaltung.

## Formatvergleich

[Vergleich mit AhaSlides und Typeform samt Vorschlägen](VERGLEICH.md) · [Stand gegenüber Slido](SLIDO-VERGLEICH.md)

Als Orientierung dienen die dokumentierten [Frage- und Quizformate von Mentimeter](https://help.mentimeter.com/en/articles/6385783-what-s-the-difference-between-quiz-slides-and-question-slides), die [Ergebnisansichten](https://help.mentimeter.com/en/articles/2350085-change-the-results-layout-for-your-menti), [Inhaltsfolien](https://help.mentimeter.com/en/articles/410480-content-slides-in-menti-live), [Slido-Umfragen](https://community.slido.com/interactive-poll-types-210), [Ideen](https://community.slido.com/interactive-poll-types-210/create-and-run-an-ideas-poll-8010) und [Quizregeln](https://community.slido.com/interactive-poll-types-210/create-and-run-a-quiz-538). Echo setzt die Formate eigenständig um. Funktionen und Wertungen unterscheiden sich im Detail.

## Betrieb und Lizenz

Für den Live-Betrieb genügt `index.html` auf einer statischen HTTPS-Website. Bei GitHub Pages wählst du **Settings → Pages → Deploy from a branch → main → / (root)**, sobald die Datei im Hauptverzeichnis des Repositorys liegt. Ein eigener Anwendungsserver, Paketmanager oder Build-Schritt entfällt. Lade nach einem Update die Seite vor der nächsten Sitzung auf allen Geräten neu. Der [Testbericht](TESTS.md) enthält die Befehle für die Modell- und Browsertests.

[Three.js](https://threejs.org/), [PeerJS](https://peerjs.com/), [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) und die Schrift [Manrope](https://github.com/googlefonts/manrope) sind mit Lizenzhinweisen in der HTML-Datei enthalten. Ohne WebGL zeigt Echo ein CSS-Balkendiagramm.

Die öffentliche Website ist ein nicht kommerzielles Projekt. [Datenschutz](https://godmodeai2025.github.io/Echo/#datenschutz) · [Impressum](https://godmodeai2025.github.io/MarkZimmermann/) · [Lizenzen und verwendete GitHub-Projekte](LIZENZEN.md)

Für den eigenen Code gilt die [MIT-Lizenz](LICENSE). Die [Importbibliotheken](vendor/README.md) haben eigene Lizenztexte. [Teamserver und Webhooks](server/README.md) sind optional.
