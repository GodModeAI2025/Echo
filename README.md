# Echo

**[Echo öffnen](https://godmodeai2025.github.io/Echo/)** · [Formatübersicht](Echo-Formate.png) · [Architektur](ARCHITEKTUR.md) · [Offline-Dokumentation](ARCHITEKTUR.html)

Mit Echo leitest du eine Live-Abstimmung, einen Workshop oder ein Quiz. Dein Browser stellt die Fragen und wertet die Antworten aus. Die Gruppe scannt einmal den QR-Code und bleibt für alle Folien im selben Tab. Die Anwendung läuft ohne Konto und ohne eigenen Anwendungsserver.

![Vorbereitung einer Sitzung in Echo](Echo-Vorschau.png)

## In fünf Schritten zur ersten Sitzung

1. **Format wählen.** Klicke in der ersten Karte auf **Skala 1–5**, um das Format zu wechseln. Über **Alle Formate** oder **Frage oder Folie hinzufügen** fügst du eine weitere Folie an.
2. **Vorbereiten.** Passe mit **Bearbeiten** Titel, Antwortmöglichkeiten und Ansicht an. Über **Vorschau** probierst du eine Antwort aus. Nutze die Pfeile zum Umsortieren und **Entwurf speichern** für eine lokale Kopie.
3. **Einladen.** Aktiviere bei Bedarf **Publikumsfragen auf allen Folien** oder **Ergebnisse lokal speichern**. Wähle **Sitzung starten**. Klicke auf den QR-Code, um ihn zu vergrößern, oder kopiere den Link. Lass den Präsentationstab geöffnet.
4. **Präsentieren.** Wechsle die Darstellung direkt über dem Ergebnis. Je nach Format kannst du Antworten verdecken, die Eingabe schließen, eine Lösung zeigen oder Ergebnisse auf den Handys freigeben. Das Symbol oben rechts vergrößert die Präsentation. Mit Esc kehrst du zurück. **Nächste Folie** schaltet die verbundenen Geräte gemeinsam weiter. Nach der letzten Folie kannst du spontan eine weitere hinzufügen.
5. **Auswerten.** Wähle **Beenden** und exportiere die Ergebnisse bei Bedarf als CSV oder JSON. Der Export funktioniert auch ohne eingeschaltete Speicherung. **Auswertung → Lokales Archiv** zeigt bereits gespeicherte Sitzungen.

## Die 23 Formate

| Format | Eingabe oder Interaktion | Anzeige |
| --- | --- | --- |
| Skala 1–5 | Eine Zahl antippen, optional per Ton senden | 3D-Säulen, Balken oder Punkte und Mittelwert |
| Bewertung | Sterne, Emojis oder Zahlen im gewählten Bereich | Balken, Säulen, Kreis, Ring oder Punkte |
| Einfachauswahl | Eine Text- oder Bildoption | Fünf Diagrammtypen, Anzahl oder Prozent, optionale Lösung |
| Mehrfachauswahl | Mehrere Optionen mit optionaler Obergrenze | Wie Einfachauswahl, zusätzlich Auswertung von Mehrfachnennungen |
| Skalenmatrix | Mehrere Aussagen einzeln bewerten, optional überspringen | Mittelwert je Aussage oder Verteilung |
| Wortwolke | Einen oder mehrere Begriffe eintragen | Gewichtete Wortwolke, Balken oder Liste |
| Offene Frage | Textbeiträge schreiben, in einer zweiten Phase bewerten | Sprechblasen, mitlaufendes Raster, Liste oder Fokus |
| Ideenboard | Vorschläge sammeln und mit Emojis bewerten | Pinnwand, Liste oder Fokus |
| Fragen & Antworten | Fragen einreichen und hochstimmen | Moderation, Antworten, Themen, Sortierung und Fokus |
| Rangfolge | Favoriten in der gewünschten Reihenfolge antippen | Rangliste mit Punkten und mittlerem Platz oder Balken |
| 100 Punkte | Exakt 100 Punkte verteilen | Mittlere Punkte je Option als Balken, Ring, Kreis oder Punkte |
| 2 × 2-Matrix | Je Eintrag einen Punkt auf zwei Achsen setzen | Mittelwerte oder Einzelpunkte, optional mit Hintergrundbild |
| Zahl schätzen | Zahl im vorgegebenen Bereich eingeben | Histogramm oder Einzelpunkte, Median, Mittelwert und optionale Auflösung |
| Bild markieren | Auf eine Stelle im Bild tippen | Markierungen oder Dichtekarte, optional mit Zielbereich und Trefferzahl |
| Kurzformular | Text, E-Mail, Datum, Telefon, Zahl, Einzel- oder Mehrfachauswahl | Nur Rücklauf auf der Bühne, einzelne Angaben im Export |
| Umfrage | Mehrere unterschiedliche Pflicht- oder Wahlfragen im eigenen Tempo gemeinsam absenden | Ergebnisse einzeln auswählen |
| Quiz mit Auswahl | Eine richtige Option oder alle richtigen Optionen auswählen | Countdown, Auflösung, Punkte und Zwischenstand |
| Quiz mit Texteingabe | Freie Antwort, mehrere Schreibweisen als Lösung möglich | Liste, Wortwolke oder Sprechblasen und Punkte |
| Bestenliste | Punkte aller bisherigen Quizrunden | Podest oder Liste |
| Anleitung | Teilnahmehinweise lesen und reagieren | Anleitung mit dem gemeinsamen QR-Code |
| Text | Mit einem Emoji reagieren | Absatz, Aufzählung, Zitat, große Zahl oder Zeitstrahl |
| Bild | Mit einem Emoji reagieren | Bild und Reaktionen |
| Video | Video selbst laden und reagieren | YouTube, Vimeo oder direkt abspielbare HTTPS-Videodatei |

![Auswahl der 23 Formate](Echo-Formate.png)

## Zählung und Moderation

- **Abstimmungen.** Pro Tab gilt die letzte gültige Antwort einer Runde. Bei Mehrfachauswahl beziehen sich Prozentwerte in Balken und Säulen auf die Zahl der abgegebenen Antworten. Kreis und Ring zeigen den Anteil an allen Nennungen. Die Rangfolge vergibt für Platz eins so viele Punkte, wie es Optionen gibt. Jeder weitere Platz bringt einen Punkt weniger. Ausgelassene Optionen zählen null.
- **Quiz.** Warte mit **Quiz starten**, bis alle bereit sind. Der erste gültige Versuch zählt. Für eine richtige Antwort gibt es 1.000 Punkte. Mit Zeitbonus und Zeitlimit sinkt die Punktzahl vom Start bis zum Ende linear auf 500. Falsche Antworten erhalten null. Ein Zeitlimit von 0 deaktiviert den Countdown. Die Auflösung schließt die Eingabe. Quiznamen erscheinen auf der Bestenliste.
- **Publikumsfragen.** Die Folie **Fragen & Antworten** sammelt Beiträge für eine Runde. Für einen unabhängigen, durchgehenden Fragenbereich aktiviere vor dem Start **Publikumsfragen auf allen Folien**. Freigegebene Fragen können hochgestimmt werden. Die Moderation sieht auch ungeprüfte Beiträge. Pausiere die Bildschirmfreigabe, bevor du diese öffnest.
- **Formulare.** Die Antworten im Kurzformular sind für die Sitzungsleitung bestimmt und stehen einzeln im Export. Bei einer Umfrage können die Ergebnisse einschließlich Freitext auf der Präsentation erscheinen. Bitte erhebe nur Daten, die du wirklich benötigst, und informiere die Gruppe vorab.
- **Medien.** Bilder werden im Browser verkleinert und direkt mit der Folie übertragen. Ein externes Video wird erst nach Auswahl von **Video laden** auf dem jeweiligen Gerät abgerufen. Dabei erhält der Anbieter Verbindungsdaten. Ob sich ein Video einbetten lässt, hängt von seiner Freigabe und dem Browser ab.

## Verbindung und Grenzen

Die öffentliche [PeerJS Cloud](https://peerjs.com/) vermittelt die WebRTC-Verbindung. Google STUN hilft bei der Adresssuche. Diese Dienste erhalten Verbindungsdaten wie IP-Adressen. Fragen und Stimmen gehen über verschlüsselte Datenkanäle zwischen den Browsern. Echo konfiguriert keinen TURN-Relayserver. Geräteisolation, Firewalls oder VPNs können die Verbindung verhindern. Beim Seitenabruf erhält der Webhost die üblichen HTTP-Anfragedaten. Die Raumkennung steht hinter dem Zeichen `#`.

**Audio für die klassische Skala 1–5.** Aktiviere am Präsentationsgerät **Mikrofon starten**. Auf dem Handy öffnest du **Per Ton abstimmen**. Ohne WebRTC liest du die Frage auf der Präsentation ab und gibst die Foliennummer ein. Trenne Kopfhörer und sende einzeln. Prüfe, ob die vierstellige Kennung erscheint. Die Tonfolge ist hörbar und unverschlüsselt. Umgebungsgeräusche und gleichzeitige Töne können stören. Die übrigen Formate benötigen WebRTC.

Wer den Link hat, kann teilnehmen. Weitere Tabs können neue Kennungen erhalten. Echo eignet sich für informelle Umfragen. Für geheime oder verbindliche Wahlen fehlen Zugangskontrolle und Identitätsprüfung. Alle Varianten, auch Umfragen im eigenen Tempo, benötigen eine laufende Präsentation. Es gibt keinen dauerhaft erreichbaren Umfrageserver und keine automatische KI-Gruppierung.

## Lokale Daten und Export

- **Laufende Sitzung.** Die aktuelle Sitzung liegt im Arbeitsspeicher der Präsentation. Neuladen beendet sie. Das Handy hält eine zufällige Kennung pro Raum in `sessionStorage`, sofern verfügbar.
- **Lokale Speicherung.** Ein Entwurf und mehrere Berichte können in IndexedDB liegen. Die Ergebnisspeicherung ist anfangs ausgeschaltet. Einschalten speichert auch bisherige Folien. Ausschalten beendet weitere Aktualisierungen. Gespeicherte Berichte kannst du im Archiv einzeln löschen. Das Archiv stellt keine Live-Verbindung wieder her.
- **Berichte.** Je nach Format enthalten sie auch Bilder, Lösungen, Quiznamen, Textbeiträge, Einzelpositionen und Formularangaben. Sie enthalten keine Tab-Kennungen oder Tonaufnahmen. Andere Seiten unter derselben Web-Origin können grundsätzlich auf denselben Browserspeicher zugreifen. Beim Löschen der Websitedaten oder im privaten Modus können Daten verloren gehen.
- **CSV** verwendet UTF-8 mit BOM und Semikolon. Die klassische Skala behält die bisherigen Ergebnisfelder. Andere Fragetypen verwenden mehrere Zeilen je Folie. Beim Kurzformular verbindet die Spalte „Datensatz“ die Felder einer Einsendung. Formelähnliche Texte erhalten ein vorangestelltes Apostroph.
- **JSON** enthält die vollständige Folienkonfiguration und die typabhängigen Ergebnisse. Verwende dieses Format für die Weiterverarbeitung. Vorschaudaten bleiben außerhalb der Berichte.

## Betrieb und Tests

Für den Betrieb genügt die [index.html](index.html) auf einer gemeinsam erreichbaren HTTPS-Website. Ein lokaler Dateipfad ist auf fremden Geräten nicht erreichbar. Bei GitHub Pages liegen die Dateien im Stammverzeichnis von `main`. Es ist kein Build nötig. Verwende auf allen Geräten die gleiche Version und lade nach einem Update vor dem Sitzungsstart neu.

```sh
node --test tests/echo.test.cjs
# Für den zusätzlichen Browsertest werden Playwright und Chromium benötigt.
node tests/browser.cjs
```

Der Browsertest vermittelt echte WebRTC-Datenkanäle lokal zwischen Chromium-Tabs. Er prüft die Formatwahl, Abstimmung, Moderation, den Wiedereinstieg, synthetische Töne und Exporte. Die öffentliche Vermittlung, physische Mikrofone und die Wiedergabe externer Videos benötigen einen gesonderten Praxistest.

## Formatvergleich

Als Orientierung dienen die dokumentierten [Frage- und Quizformate von Mentimeter](https://help.mentimeter.com/en/articles/6385783-what-s-the-difference-between-quiz-slides-and-question-slides), die [Ergebnisansichten](https://help.mentimeter.com/en/articles/2350085-change-the-results-layout-for-your-menti), [Inhaltsfolien](https://help.mentimeter.com/en/articles/410480-content-slides-in-menti-live), [Slido-Umfragen](https://community.slido.com/interactive-poll-types-210), [Ideen](https://community.slido.com/interactive-poll-types-210/create-and-run-an-ideas-poll-8010) und [Quizregeln](https://community.slido.com/interactive-poll-types-210/create-and-run-a-quiz-538). Echo setzt die Formate eigenständig um. Funktionen und Wertungen unterscheiden sich im Detail.

## Lizenz

[MIT](LICENSE). Die Datei enthält [Three.js](https://threejs.org/), [PeerJS](https://peerjs.com/), [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) und die Schrift [Manrope](https://github.com/sharanda/manrope). Die zugehörigen Lizenzhinweise stehen in der HTML-Datei.
