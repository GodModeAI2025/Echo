# Echo 4 – Architektur und Datenflüsse

> Diese Dokumentation beschreibt einen früheren Stand. [Echo 5 mit den aktuellen Abläufen, Betriebsarten und Grenzen](ECHO-5.md)

**Technische Dokumentation zur [Anwendung](index.html) · 17. Dezember 2026**

### Ergänzungen für Echo 4

Die Live-App bleibt eine einzelne HTML-Datei. Der optionale Import lädt PDF.js oder fflate vom selben Webserver. Dokumente werden lokal zerlegt. Nur übernommene Folien werden Teil des Plans. Als Umfrage oder Teamplan veröffentlichte Inhalte liegen zusätzlich auf dem selbst betriebenen Server.

Beim Bündeln bleibt der Verlauf in der laufenden Moderation. Originale, Unterstützungen und Status werden dort für jede Zusammenführung getrennt gehalten. Die Bühne und die Teilnehmenden erhalten keine Wählerlisten. Beim Trennen verteilt Echo die früheren Stimmen zurück. Zwischenzeitliche Rücknahmen gelten auch für die ursprünglichen Beiträge. Neue Gruppenstimmen bleiben beim Hauptbeitrag. Das Archiv enthält keine Wiederherstellungsdaten.

Schrittweise Fragebögen übermitteln pro erreichtem Feld den Index und den Fortschritt. Der Host prüft die endgültigen Antworten anhand der Bedingungen. Der Teamserver speichert die Navigation nach Umfrage, gehashter Tab-Kennung, Folie und Feld. Die Auswertung zählt jeden Tab einmal je Schritt. Ein offener Schritt kann eine noch laufende Teilnahme sein. Skizzen bestehen aus begrenzten Strichlisten und erscheinen nach Freigabe. Die Übernahme freigegebener Zeichnungen ins Archiv folgt der Einstellung für Texte.

Der optionale Server kann ausgewählte Anzahlen mit einer Ereigniskennung an einen vorgegebenen HTTPS-Empfänger liefern. Das erfordert eine Betreiberkonfiguration und eine bewusste Freigabe. Die Datenbank speichert Zustellstatus und Versuche. Weitere Hinweise zu Einrichtung und Wiederholungen stehen in der Serveranleitung.

[Serveranleitung](server/README.md)


Echo ist eine browserbasierte Umfrage mit einem gemeinsamen QR-Code, moderiertem Q&A und Quiz. **Die Moderation führt die Sitzung in einem Browser-Tab.** Dieser Tab verwaltet Fragen und Stimmen, prüft Eingaben, berechnet Ergebnisse und entscheidet, welche Inhalte öffentlich werden. Ein separates Fenster dient als Bühne.

[Bedienungsanleitung](README.md) · [Vergleich mit Slido](SLIDO-VERGLEICH.md) · [Testbericht](TESTS.md)

| Frage | Kurzantwort |
| --- | --- |
| Wie viele Dateien werden zum Betrieb benötigt? | Eine statisch ausgelieferte `index.html` mit CSS, JavaScript, Bibliotheken, Symbolen und Schrift. |
| Was passiert beim Scannen? | Das Handy lädt dieselbe Datei und entnimmt dem URL-Fragment die Raumkennung. Die Moderation muss keinen Code scannen. |
| Fließen die Antworten direkt? | Ja. Nach dem Verbindungsaufbau trägt ein verschlüsselter WebRTC-Datenkanal die Nutzdaten zwischen zwei Browsern. Der optionale Schallweg ist hörbar und unverschlüsselt. |
| Welche externen Dienste gibt es? | Den statischen Webhost, die öffentliche PeerJS Cloud zur Signalisierung und Google STUN zur Adresssuche. Bei Videoabruf zusätzlich den jeweiligen Anbieter. Echo betreibt keinen eigenen Anwendungsserver und konfiguriert keinen TURN-Relayserver. |
| Wo bleiben die Daten? | Standardmäßig im laufenden Tab. Auf Wunsch schreibt der Browser der Moderation Entwurf und Ergebnisberichte in IndexedDB. Downloads werden im Dateisystem abgelegt. |
| Was passiert beim Schließen? | Die Moderation und die Annahme weiterer Antworten enden. Ein gespeicherter Bericht lässt sich später lesen und exportieren. |

## 1. Systemaufbau

Das Diagramm beschreibt den Betrieb einer **Live-Sitzung**. In Echo 4 können weitere Browser über einen rollenbeschränkten Datenkanal bei der Q&A-Moderation helfen. Ein optionaler eigener [Teamserver](server/README.md) stellt unabhängig vom Live-Raum Umfragen und Pläne über HTTP bereit. Die GitHub-Pages-Fassung benötigt diesen Dienst nur für die dort beschriebenen Zusatzfunktionen. Die anderen drei Diagramme zeigen jeweils den grundlegenden Ablauf einer Live-Sitzung.

```mermaid
flowchart TB
    Web["HTTPS-Webhost mit index.html"] --> Clients
    Signal["PeerJS Cloud für Signalisierung"] <-.-> Clients
    Stun["Google STUN zur Adresssuche"] <-.-> Clients
    subgraph Clients["Echo in den Browsern"]
        direction TB
        Mobile["Je ein Tab pro Teilnahme"]
        Host["Moderation und Sitzungszustand"]
        Mobile <-->|WebRTC-Datenkanal| Host
        Mobile -->|Optionaler Ton im Raum| Host
    end
    Host -->|Öffentliche Ansicht| Screen["Bühnenfenster"]
    Host -->|Optional| Local[("IndexedDB")]
    Host --> Download["CSV, JSON und Druck"]
```

Das System hat eine Sternstruktur. Jedes teilnehmende Gerät hält eine eigene Verbindung zur Moderation. Die Handys müssen sich untereinander weder finden noch verbinden. Das Hostgerät übernimmt die Arbeit für alle Teilnehmenden. Seine verfügbare Bandbreite, Browserressourcen und Erreichbarkeit bestimmen die praktische Gruppengröße.

### Ansichten in derselben Datei

| Adresse | Rolle und Berechtigungen |
| --- | --- |
| `https://example.org/Echo/` | Vorbereitung und Moderation. Die WebRTC-Registrierung beginnt mit **Sitzung starten**. |
| `https://example.org/Echo/#join=a17c5193e50c4abba7069b765b5a422f` | Teilnahme. Ein Link gilt für die gesamte Sitzung. Der Tab erhält seine aktuelle Frage und seine eigene Antwort. |
| `#stage=<zufälliger Schlüssel>` | Öffentliche Bühne im Browser der Moderation. Sie erhält einen lokalen, gefilterten Datenstand über `BroadcastChannel`. Der Schlüssel ist von der Raumkennung unabhängig. |
| `#moderate=<Raum>.<Geheimnis>` | Mitmoderation von Publikumsfragen, unabhängig von der öffentlichen Einladung. Geheimen Link ausschließlich vertraulich teilen. |
| `#rooms=…` | Feste Liste von Live-Teilnahmelinks mit Raumnamen, ohne Zugangscodes. |
| `#survey=<Kennung>` | Auf dem Teamserver gespeicherter Fragebogen. Die Server-API erhält die Kennung und die eingereichten Antworten. |

Der Gastgeber erstellt das QR-Bild lokal. `invite()` entfernt vorhandene URL-Parameter und setzt das Fragment `#join=…`. Die statische Seite muss deshalb auch ohne Abfrageparameter erreichbar sein. Der Browser sendet Fragmente beim HTTP-Abruf nicht an den Webhost. Die Raumkennung wird beim anschließenden Verbindungsaufbau Teil der bei PeerJS bekannten Host-ID. Wer den Einladungslink besitzt, kann teilnehmen.

Die Bühne verwendet dasselbe Browserprofil und dieselbe Origin wie der Arbeitstab. Der Kanal heißt `echo-stage-<Schlüssel>`. Das Fenster sendet `ready` und erhält die aktuelle öffentliche Ansicht. Aus dem Bühnenkanal verarbeitet der Host ausschließlich diese Aktualisierungsanfrage. Das Fenster eröffnet keine PeerJS-Verbindung und hat keine Steuerschaltflächen. Ein separates Fenster ersetzt keine Sicherheitsgrenze gegenüber fremden Skripten auf derselben Origin.

## 2. Komponenten

Die Anwendung ist in die Skriptblöcke `echo-model`, `echo-qa` und `echo-app` der HTML-Datei gegliedert. Die davor eingebetteten Bibliotheken lassen sich anhand ihrer Lizenzhinweise zuordnen.

| Bereich | Bausteine im Quelltext | Aufgabe |
| --- | --- | --- |
| Planung | `makeQuestion()`, `validQuestion()`, `setupPlan()` | Fragen erstellen, Optionen und Quizlösung prüfen, sortieren, Vorlagen und lokalen Entwurf laden |
| Erweiterter Editor | `formats`, `groups`, `editSlide()`, `validate()`, `wrapSlide()` | 31 Frage- und Folienformate konfigurieren, im gleichen Plan wie die sieben Basisformate speichern |
| Teilnahme | `ballot()`, `accepts()`, `publicQuestion()` | Eingabe passend zur Folie aufbauen, am Host validieren und Lösungen vor der Freigabe zurückhalten |
| Erweiterte Ergebnisse | `richResult()`, `boardRows()`, `paint()`, `detailReport()` | Formatabhängig aggregieren und für Bühne, Handy und Bericht aufbereiten |
| Sitzungssteuerung | `begin()`, `makeCard()`, `setRound()`, `finish()` | Zustand der Runden, Sichtbarkeit, Antwortzeit und Ende der Sitzung verwalten |
| Einladung | QR Code Generator 1.4.4, `invite()` | Eine Einladung als QR-Code und kopierbaren Link darstellen |
| WebRTC | PeerJS 1.5.5, `launch()`, `accept()`, `connect()` | Verbindungen herstellen, Tab-Kennung zuordnen, nach Abbrüchen erneut verbinden |
| Annahme | `valueOfVote()`, `storeVote()`, `keyFor()` | Typ, Reihenfolge, Zeitfenster und Wert prüfen. Die maßgebliche Entscheidung trifft der Host. |
| Moderation | `incomingQA()`, `openReview()`, `released()`, `sharePost()` | Private Eingänge und freigegebene Beiträge trennen, Themen setzen, Unterstützungen zählen |
| Audio | Web Audio API, `packetFor()`, `transmit()`, `Decoder`, `receive()` | Hörbare Symbole erzeugen und mit einem AudioWorklet lokal auswerten |
| Auswertung | `counts()`, `quizScore()`, `highScores()`, `completeCount()` | Verteilungen, Rankings, Punktestand und vollständig ausgefüllte Fragebögen berechnen |
| Anzeige | Three.js r160, `chart()`, `drawView()`, `project()`, `showStats()` | Säulen, Balken, Wortwolke, Freitext, Q&A und Quiz auf den jeweiligen Geräten zeigen |
| Speicherung | `report()`, `query()`, `save()`, `showArchive()` | Datensparsame Berichte erzeugen und optionale lokale Kopien verwalten |
| Export | `csvData()`, `downloadReport()`, `window.print()` | UTF-8-CSV und JSON erzeugen, die aktuelle Auswertung für den Druck formatieren |

## 3. WebRTC und Nachrichten

```mermaid
sequenceDiagram
    participant H as Moderation
    participant S as PeerJS Cloud
    participant T as Teilnahme
    H->>S: Raum als Peer registrieren
    H-->>T: QR-Code mit Teilnahmelink
    T->>S: Verbindungsangebot für den Raum
    S->>H: Angebot zustellen
    H->>S: Verbindungsantwort
    S->>T: Antwort zustellen
    Note over H,T: ICE prüft die Routen mit STUN
    Note over H,T: Direkter verschlüsselter Datenkanal steht
    T->>H: hello mit Tab-Kennung
    H->>T: question mit Runde und eigener Antwort
    T->>H: vote mit Runde und Wert
    H->>H: Prüfen, speichern und zählen
    H->>T: question mit accepted und gezähltem Wert
    opt Freigegebener Zwischenstand auf Handys
        H->>T: stats nach eigener Abgabe
    end
    T->>H: ask mit Publikumsfrage
    H->>H: Moderation prüft den Beitrag
    H->>T: qaItem nach Freigabe
    H->>T: end beim Beenden
```

### Verbindungsaufbau

1. Die Moderation erzeugt mit `crypto.getRandomValues` eine zufällige 128-Bit-Raumkennung. Sie registriert `echo-<room>` über den gesicherten PeerJS-Signalisierungsdienst auf `0.peerjs.com:443`.
2. Jedes Handy lädt nach dem Scan dieselbe HTML-Datei. Es erzeugt eine eigene Peer-ID mit dem Präfix `v-` und eine getrennte Tab-Kennung für den Raum. Soweit möglich, bleibt die Tab-Kennung in `sessionStorage` unter `echo-<room>` verfügbar.
3. Über PeerJS tauschen die Endpunkte Verbindungsbeschreibungen und ICE-Kandidaten aus. ICE prüft mögliche Netzwerkwege. `stun:stun.l.google.com:19302` hilft, die nach außen verwendete Adresse zu ermitteln. Ein direkt nutzbarer Weg kann innerhalb eines LANs oder über das Internet entstehen.
4. Eine zuverlässige WebRTC-Datenverbindung transportiert die Nachrichten über SCTP und DTLS. PeerJS verwendet die binäre Serialisierung (`binary`) und kann größere Nachrichten wie Folien mit verkleinerten Bildern in Teilen übertragen. Die Beispiele zeigen die logischen Nachrichten als JSON. Echo überträgt darüber keine Mikrofonspur. Der PeerJS-Dienst dient der Signalisierung. Ohne geeigneten direkten Netzwerkweg bleibt der Datenkanal geschlossen.
5. Das Handy sendet `hello`. Die Moderation bindet die Kennung an die konkrete Verbindung. Eine neue Verbindung derselben Kennung ersetzt die ältere. Bei `vote` bestimmt der Host den Stimmschlüssel aus der Verbindung. Ein selbst mitgeschicktes Kennungsfeld in einer Stimme hat keine Wirkung.

### Beispiel einer Abgabe im Basisformat aus Echo 2

Der folgende Ausschnitt enthält vier Nachrichten aus einem Test mit ausgeschaltetem Q&A. Die Richtung wechselt bei jeder Zeile. `null` steht für eine noch fehlende Stimme.

```jsonl
{"type":"hello","id":"d4c3b2a1a7ef4bd98d48d6821c4287b6"}
{"type":"question","round":1,"total":1,"kind":"scale","question":"Wie hoch ist deine Motivation heute?","value":null,"locked":false,"waiting":false,"audio":true,"survey":false,"qa":false,"keepText":false,"persist":false,"remaining":null,"results":false,"scale":5,"left":"Sehr niedrig","right":"Sehr hoch"}
{"type":"vote","round":1,"value":4}
{"type":"question","round":1,"total":1,"kind":"scale","question":"Wie hoch ist deine Motivation heute?","value":4,"locked":false,"waiting":false,"audio":true,"survey":false,"qa":false,"keepText":false,"persist":false,"remaining":null,"results":false,"scale":5,"left":"Sehr niedrig","right":"Sehr hoch","accepted":true}
```

Die Antwort des Hosts ist erneut ein `question`-Datensatz. `accepted: true` bestätigt den gezählten Wert. `refused: true` kennzeichnet einen ungültigen oder verspäteten Versuch. Das Gerät erhält dabei den maßgeblichen aktuellen Stand. Beim Wiederverbinden kann es die bereits gezählte Stimme wieder anzeigen.

| Nachricht | Richtung | Verwendung |
| --- | --- | --- |
| `challenge`, `prove` | Beide Richtungen | Optionaler Zugangscode bzw. Geheimnis für die Mitmoderation. Der Host gibt vor der Zulassung keine Fragedaten frei. |
| `brand` | Host → Handy | Sitzungsname, Farbe, Schrift und optionales Logo |
| `modState`, `modCommand`, `modPreview` | Host ↔ Mitmoderation | Posteingang ohne Autorenkennungen, Moderationsaktionen, Stimmenvorschau |
| `hello`, `vote` | Handy → Host | Verbindung zuordnen, einzelnen Wert oder Liste senden |
| `step` | Handy → Host | Im eigenen Tempo eine andere Frage anfordern. Jede Verbindung hat eine eigene aktuelle Seitennummer. |
| `question`, `board` | Host → Handy | Persönlicher Fragenstand oder Einstieg in eine reine Q&A-Sitzung |
| `stats` | Host → Handy | Optionale sichtbare Verteilung für die aktuelle Frage nach eigener Abgabe |
| `ask`, `like`, `comment` | Handy → Host | Beitrag einreichen oder Unterstützung setzen und zurücknehmen |
| `qaReset`, `qaItem`, `qaRemove` | Host → Handy | Öffentliche Liste beim Beitritt aufbauen, einen Beitrag ändern oder entfernen |
| `qaPause`, `qaStatus` | Host → Handy | Pausenstatus und Rückmeldung an die einreichende Person |
| `react` | Handy → Host | Freigegebenen Beitrag einer Folie bewerten |
| `reactions` | Host → Handy | Liste mit sichtbaren Beiträgen und Reaktionen aktualisieren |
| `end` | Host → Handy | Sitzung beenden und gegebenenfalls den eigenen Quizstand mitteilen |

Das System prüft die Nummer der Runde. Bei moderierten Sitzungen gilt die aktive Frage für alle. Bei Fragebögen gilt die pro Kennung gewählte Seite. Eine nachträglich eingehende Stimme zu einer früheren Frage wandert dadurch nicht in die nächste Runde.

## 4. Audio als paralleler Eingangsweg

```mermaid
flowchart TD
    A["Handy kodiert eine Zahl"] --> B["17 hörbare Töne"]
    B -->|Schall im Raum| D["Mikrofon der Moderation"]
    D --> E["AudioWorklet dekodiert"]
    E --> F{"Runde, Format, Wert und CRC gültig?"}
    F -->|Ja| G["Stimme setzen oder ersetzen"]
    F -->|Nein| I["Verwerfen"]
```

Die Moderation öffnet das Mikrofon nur nach einem Klick und der Browserfreigabe. Die Teilnehmenden entscheiden einzeln, ob sie einen Ton abspielen. Die laufende WebRTC-Verbindung bleibt davon unabhängig. Unterstützt sind moderierte Skalen von 1 bis 5 und Einfachauswahl mit bis zu fünf Optionen. In anderen Formaten wird das Mikrofon beim Wechsel gestoppt.

### Aufbau einer Tonfolge

Für die Beispielkennung aus Abschnitt 3 ändert ein Handy seine Antwort in Runde 1 von 4 auf 5. `packetFor()` erzeugt das Paket `a17dd4c3b2a15b2`.

| Feld | Beispiel | Herleitung |
| --- | --- | --- |
| Rundenkennung | `a17d` | Erste vier Hex-Zeichen des Raums `a17c` plus Rundennummer 1, modulo 65.536 |
| Stimmschlüssel | `d4c3b2a1` | Erste acht Hex-Zeichen der Tab-Kennung |
| Wert | `5` | Skalenwert oder Nummer der Option |
| CRC-8 | `b2` | Prüfsumme über die 13 vorangehenden Hex-Zeichen |

`transmit()` sendet zwei Starttöne und die 15 Datensymbole. Jedes Symbol belegt 100 Millisekunden. Eine Folge dauert etwa **1,7 Sekunden**. Die Frequenz ergibt sich aus `880 Hz + 125 Hz × Symbolwert`. Die Werte 0 bis 15 stehen für Hex-Zeichen. Die Werte 16 und 17 kennzeichnen den Start.

Ein AudioWorklet analysiert das Mikrofonsignal in 20-Millisekunden-Fenstern. Der Decoder misst mit dem Goertzel-Verfahren die Energie der 18 Frequenzen. Pro Symbol müssen mindestens drei von vier ausgewerteten Fenstern übereinstimmen. `receive()` prüft Format, CRC, Rundenkennung und zulässigen Wert. `storeVote()` prüft zusätzlich den Sperrzustand.

Die Moderation zeigt als Empfangshinweis die letzten vier Zeichen des kurzen Schlüssels. Bei vorhandener Datenverbindung kommt die Bestätigung auch auf dem Handy an. Ohne WebRTC muss die Person die Fragenummer ablesen, die Stimme einzeln senden und die Bestätigung auf der Bühne prüfen.

**Grenzen.** Der kurze Schlüssel hat 32 Bit. Kollisionen sind möglich. Der 16-Bit-Rundencode und die CRC erkennen Verwechslungen und Übertragungsfehler nur begrenzt. Sie authentifizieren die sendende Person nicht. Schall ist hörbar, aufzeichenbar, wiederholbar und störanfällig. Echo speichert keine Tonaufnahmen.

## 5. Stimmen, Moderation und Sichtbarkeit

```mermaid
flowchart TD
    W["Geprüfte Stimmen"] --> V["Runden im Arbeitsspeicher"]
    Q["Q&A-Posteingang"] --> M{"Freigegeben?"}
    V -->|Texte| M
    V -->|Zahlen und Listen| R["Aggregierte Ergebnisse"]
    M -->|Ja| P["Öffentliche Beiträge"]
    M -->|Nein| N["Nur bei der Moderation"]
    P --> L["Ansichten für das Publikum"]
    R -->|Sichtbar| L
    R --> S["Bericht ohne Tab-Kennungen"]
    P -->|Anzahl, optional Wortlaut| S
    S -->|Auf Wunsch| D[("IndexedDB")]
    S --> F["CSV, JSON oder Druck"]
    D --> X["CSV oder JSON"]
```

### Zusammengeführte Fragen

Die Funktion `mergePreview()` bildet die Vereinigungsmenge der Unterstützerkennungen beider aktiven Beiträge. Der Host berechnet die Menge bei der Bestätigung erneut. Bei gleichzeitig eintreffenden Stimmen kann das Endergebnis von der Vorschau abweichen. Wenn eine Frage inzwischen entfernt, zusammengeführt oder freigegeben wurde, muss die Moderation die Auswahl erneut prüfen.

`joinThreads()` behält die Hauptfrage. Der öffentliche Text, der angezeigte Name und die Freigabe der Hauptfrage bleiben bestehen. Die zweite ID wird aus der öffentlichen Ansicht entfernt. Das gemeinsame Objekt übernimmt die Menge beider Autoren und Unterstützer. Frühere Autoren können eine bestehende Unterstützung zurückziehen. Kommentare behalten ihren Freigabestatus. Eine zweite abweichende Moderationsantwort bleibt als Antwort der Moderation erhalten. Solange mindestens eine Frage offen war, bleibt die Gruppe offen.

`teamSnapshot()` gibt der Mitmoderation auch die noch nicht freigegebenen Texte und die Formulierungen vor dem Zusammenführen. Die öffentlichen Geräte bekommen ausschließlich freigegebene Kommentare sowie die Gesamtzahl der ursprünglichen Fragen. Der reduzierte Bericht behält keine zweite Originalformulierung. Die Bühnenbegrenzung ist eine Darstellungsoption. Das Publikum kann im Feed weiterhin alle freigegebenen Fragen sehen.

Die getrennten Fragenfolien führen ihre Reaktionen als Map nach Kennung zusammen. Bei einer Überschneidung hat die erste Reaktion an der Hauptfrage Vorrang. Die lokale Ähnlichkeitsfunktion gewichtet gemeinsame Begriffe und Zeichenfolgen. Sie verändert die Daten nie von sich aus.

### Ein gemeinsamer Zustand pro Runde

Eine Rundenkarte enthält die Fragendefinition, eine `Map` der Stimmen, Freigabe- und Ablehnungsmengen, Sichtbarkeit, Sperre und Zeitgrenzen. `keyFor()` nimmt für beide audiofähigen Frageformen den kurzen Schlüssel. So ersetzen sich im selben Tab eingehende WebRTC- und Audiostimmen. Die anderen Formate, Q&A und die Quizwertung nutzen die volle 128-Bit-Tab-Kennung.

| Aktion | Stimmen im Arbeitsspeicher | Anzahl | Mittelwert |
| --- | --- | --- | --- |
| A sendet 4, B sendet 3 und C sendet 5 über WebRTC | 4, 3, 5 | 3 | 4,0 |
| A sendet anschließend 5 per Ton | 5, 3, 5 | 3 | 4,3 |

Die Verteilung lautet `[0, 0, 1, 0, 2]`. Der Mittelwert ist `13 / 3`. Die Live-Ansicht zeigt 4,3, der Bericht enthält 4,3333. Ohne Stimmen bleibt der Mittelwert `null`. Die Höhe der 3D-Säulen bezieht sich auf die größte Häufigkeit der Runde. Anzahl und gerundeter Prozentwert stehen darunter. Fehlt WebGL, übernimmt eine CSS-Darstellung.

### Prüfung der sieben Basisformate

| Interner Typ | Gültige Nutzlast und Auswertung |
| --- | --- |
| `scale` | Ganze Zahl innerhalb der gewählten Skala 1–5 oder 1–10 |
| `single` | Ganze Zahl von 1 bis zur Zahl der Optionen |
| `multi` | Nicht leere Liste unterschiedlicher gültiger Indizes. Jede Auswahl wird gezählt, der Nenner ist die Zahl der Stimmzettel. |
| `rank` | Vollständige Permutation aller Indizes. Bei `N` Optionen erhält Position `i` den Wert `N + 1 − i`. Sortierung nach Punktesumme, Anzeige als Mittelwert. |
| `words` | Ein Begriff bis 32 Zeichen. Nach Freigabe werden kompatible Unicode-Schreibweisen per NFKC und deutscher Kleinschreibung gruppiert. |
| `text` | Bis 280 Zeichen. Nur die freigegebene Fassung gelangt in die öffentliche Textliste. |
| `quiz` | Eine gültige Optionsnummer nach dem gemeinsamen Start. Die erste gültige Antwort bleibt fest. |

Der Plan ist auf 50 Fragen oder Folien begrenzt. Der Schnelleditor erlaubt pro Frage 120 Zeichen, zwei bis acht unterschiedliche Optionen mit je 60 Zeichen und Skalenbeschriftungen mit bis zu 32 Zeichen. Textlängen entsprechen JavaScript-Stringlängen. Emoji können mehrere Einheiten belegen.

### Erweiterte Folien

Eine erweiterte Folie trägt die Konfiguration in `q.slide`. Ihr interner Typ ist `detail` oder bei einem Quiz `quiz`. Die aktuelle Frage enthält nach dem Start die bereinigte Folie in `slide`. Die Funktion `publicQuestion()` entfernt auch aus Unterfragen Lösungsschlüssel, Zielpunkte und Musterantworten. Auswahlindizes im erweiterten Datenmodell beginnen bei null. Die Audioübertragung zählt weiterhin ab eins.

Der Editor speichert Ansicht und Grenzen pro Format. Die Moderation validiert die Antworten formatabhängig. Eine Punkteverteilung muss beispielsweise genau 100 ergeben, bei der Rangfolge sind doppelte Plätze ungültig. Eine Bildmarkierung wird relativ zum Bild gespeichert. Für ein Kurzformular oder eine Umfrage wird jedes Feld einzeln geprüft.

Bei sichtbaren Ergebnissen enthält `info.detail` die passenden Daten für die Darstellung. Kurzformulare enthalten auf der Bühne keine Einzelantworten. Bei einer Umfrage können bereits die Zahlen erscheinen, während die Moderation die Texte prüft. Das Ideenboard und die Publikumsfragen auf einer Folie haben jeweils eine eigene Beitragsliste. Das sitzungsweite Q&A läuft getrennt davon.

### Was die einzelnen Ansichten erhalten

- **Moderation** – Ungeprüfte Wörter und Texte bleiben im Arbeitstab. Den Q&A-Posteingang sehen auch zugelassene Mitmoderierende. Bei einer geänderten Antwort erlischt die frühere Freigabe. Eine Freigabe prüft erneut, ob sie noch zur angezeigten Fassung gehört.
- **Bühne** – `publicView()` erzeugt einen eigenen Datensatz. Bei verdeckten Ergebnissen bleiben nur die Gesamtzahl und die zulässigen Beschriftungen sichtbar. Der Q&A-Bereich erhält ausschließlich veröffentlichte Beiträge, die Anzahl der Unterstützungen, Themen, Antworten und öffentliche Zustände.
- **Handy** – `current()` liefert die eigene Abgabe. Bei aktivierter Ergebnisansicht sendet `updateStats()` nur bereits abstimmenden Geräten die sichtbaren Ergebnisse ihrer Frage. Textübersichten der Basisformate sind auf 40 Einträge und etwa 9.000 Byte für die Zeilen begrenzt. Weitere Texte bleiben auf der Bühne sichtbar. Ein Verdecken löscht die Anzeige im normalen Client. Frühere Kopien lassen sich nicht zurückrufen.
- **Q&A** – Bei manueller Freigabe bleiben neue Einreichungen zunächst privat. Nach Freigabe oder bei aktivierter direkter Veröffentlichung ohne Filtertreffer sendet der Host je Beitrag ein öffentliches Objekt. Eine zufällige Beitrags-ID dient dem Aktualisieren und Entfernen. Autorenschlüssel und die Liste der Unterstützenden bleiben beim Host. Eine Kennung kann andere Beiträge einmal unterstützen und diese Wahl zurücknehmen. Themenfilter gelten lokal. Die Moderation kann neue Einreichungen pausieren.
- **Quiz** – Während des Wartens bleiben Frage und Optionen beim Host. Nach dem Start erhalten die Geräte den Text, die Optionen und gegebenenfalls die verbleibende Zeit. Der Host prüft die Frist bei jeder Abgabe auch dann, wenn der Browser einen Timer verzögert. Erst **Auflösen** teilt die Lösung mit. Jede richtige Antwort zählt standardmäßig einen Punkt. Bei aktiviertem Zeitbonus mit Countdown zählt eine richtige Antwort je nach verbleibender Zeit 500 bis 1.000 Punkte. Das erweiterte Quiz kann auch direkt beim Folienwechsel beginnen. Gleiche Punktzahlen erhalten denselben Rang. Gastnamen und Einzelpunkte bleiben außerhalb von Archiv und Export. Die mitgelieferten Vorlagen sind öffentlich lesbare Beispiele.

Eine Q&A-Sitzung kann ohne Fragekarten laufen. `board` öffnet dann direkt das Eingabeformular. Bei einem Fragebogen mit eigenem Tempo bleiben alle geöffneten Karten parallel verfügbar. `completeCount()` zählt die Kennungen, die in jeder Karte einen Eintrag haben. Eine eingereichte und später abgelehnte Textantwort zählt als Abgabe. Die Zahl der Freigaben ist separat ausgewiesen.

## 6. Speicherung und Export

`report()` bildet einen Bericht aus den bereits geöffneten Runden. Bei ausschließlichem Q&A ist `runden` leer. Standardmäßig enthält der Bericht für Publikumsbeiträge ausschließlich Zählwerte. Bei aktivierter Textübernahme werden auch freigegebene Inhalte übernommen. Fragetexte und Auswahloptionen der Moderation sind immer Teil der jeweiligen Runde.

| Speicher oder Datei | Inhalt und Lebensdauer |
| --- | --- |
| Arbeitsspeicher | Plan, Einzelstimmen, Verbindungen, Freigaben, Quizwertung und Q&A für die laufende Seite. Nach dem Beenden bleibt die Auswertung im Tab verfügbar. |
| `sessionStorage` | Zufällige Tab-Kennung auf dem Teilnehmergerät, sofern erlaubt. Ein Neuladen im selben Tab kann die Kennung wiederverwenden. |
| IndexedDB `EchoHybridReports`, Version 1 | Object Store `sessions` mit Schlüsselpfad `id`. Der Entwurf verwendet `draft`. Jede Auswertung erhält einen unabhängigen Zufallsschlüssel. |
| Entwurf | Fragetypen, Texte, Optionen, richtige Quizantworten, Zeitlimits und Ablauf. Ältere Entwürfe mit einer Textliste werden als 5er-Skalen geladen. Folienlisten aus der früheren Galerie übernimmt `wrapSlide()` in den aktuellen Plan. |
| Berichtsschema `version: 3` | Zusammengefasste Ergebnisse einschließlich Zeitpunkten, optionaler Q&A-Zahlen, Quiz-Trefferquote und Zahl vollständiger Fragebögen. Alte Skalenberichte bleiben lesbar. |
| Export | Eine Datei enthält den jeweils berechneten Bericht ohne IndexedDB-Schlüssel. Der Druckdialog verwendet die aktuelle Auswertung und blendet Bedienelemente aus. |

`changed()` bündelt Aktualisierungen für die Anzeige und die optionale Speicherung. `save()` reiht Schreibvorgänge nacheinander ein. Eine Revisionsnummer überspringt überholte Aufträge. Beim Beenden stößt Echo die abschließende Speicherung direkt an. Warte vor dem Schließen auf **Lokal gespeichert**. Bei einem Datenbankfehler wird die Speicherung abgeschaltet, ein Hinweis erscheint und der Export bleibt verfügbar.

Ausschalten lässt vorhandene Archivstände unverändert. Spätere Änderungen, etwa eine entfernte Frage, erreichen diese ältere Kopie dann nicht mehr. Gespeicherte Einträge lassen sich über **Lokales Archiv** löschen. Der lokale Speicher ist an Web-Origin und Browserprofil gebunden. Er kann in privaten Sitzungen oder nach einer Bereinigung fehlen.

Bei erweiterten Runden enthält JSON außerdem `typ`, `folie` und `ergebnis`. Bilder können die Datei vergrößern. Einzelpositionen, Schätzwerte und freigegebene Texte können Rückschlüsse auf Personen erlauben. Die Übernahme einzelner Kurzformularangaben wird vor dem Start unabhängig von der Textübernahme aktiviert. Ohne diese Freigabe enthält `ergebnis.answers` keine Datensätze. Die Druckansicht zeigt bei Formularen nur den Rücklauf. Die CSV ordnet die Formularfelder über **Option Nr.** derselben Einsendung zu.

### Ergänzungen in Version 3

`raum` enthält den Sitzungstitel. `beteiligung` enthält die Zahl jemals verbundener und aktiver Tabs, die Quote sowie aggregierte Stimmungsschätzungen. Zusätzliche Q&A-Werte zählen gebündelte Fragen und öffentliche Kommentare. Die Textübernahme steuert auch den Wortlaut öffentlicher Kommentare. Ein gesonderter Tab-Export enthält eine fortlaufende Tab-Nummer und geeignete Antworten ohne Freitexte, Kurzformulare oder Umfragefolien. Er ist vor dem Start ausdrücklich zu aktivieren und schaltet Audio aus. XLSX wird im Browser als ZIP mit XML-Tabellen erzeugt. Das Archiv bewahrt die optionalen Texte und Formulardaten entsprechend den Einstellungen, keine Tab-Nummernliste.

### JSON-Beispiel einer Basisskala aus Version 2

Die folgenden Daten entstanden mit den drei Beispielstimmen aus Abschnitt 5. Die Testumgebung setzte Raumkennung und Zeitpunkte auf feste Werte und schaltete Q&A aus.

```json
{
  "version": 2,
  "start": "2026-12-17T09:00:00.000Z",
  "ende": "2026-12-17T09:02:00.000Z",
  "modus": "Moderiert",
  "texteEnthalten": false,
  "runden": [
    {
      "nummer": 1,
      "frage": "Wie hoch ist deine Motivation heute?",
      "art": "scale",
      "beginn": "2026-12-17T09:00:00.000Z",
      "stand": "2026-12-17T09:02:00.000Z",
      "stimmen": 3,
      "durchschnitt": 4.3333,
      "skala": 5,
      "pole": [
        "Sehr niedrig",
        "Sehr hoch"
      ],
      "verteilung": [
        0,
        0,
        1,
        0,
        2
      ]
    }
  ]
}
```

### Dieselbe Runde als CSV

Die CSV enthält eine Kopfzeile und je eine Zeile pro Ausprägung. Sie verwendet UTF-8 mit BOM, Semikolon als Trennzeichen, CRLF-Zeilenenden und Dezimalkomma. `csvCell()` verdoppelt Anführungszeichen. Bei typischen Formelanfängen wie `=`, `+`, `-` und `@` setzt Echo ein Apostroph davor. Die Werte für die Gesamtzahl je Frage wiederholen sich pro Zeile. Summiere für eine Verteilung die Spalte **Anzahl**.

```csv
"Beginn UTC";"Frage Nr.";"Typ";"Frage";"Stand UTC";"Stimmen gesamt";"Durchschnitt";"Option Nr.";"Option oder Beitrag";"Anzahl";"Prozent";"Punkte";"Ø Punkte";"Richtig";"Freigegeben";"Antwort der Moderation";"Beantwortet";"Zeitlimit (s)";"Modus";"Skala links";"Skala rechts";"Thema"
"2026-12-17T09:00:00.000Z";"1";"Skala";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:02:00.000Z";"3";"4,3333";"1";"1";"0";"0";"";"";"";"";"";"";"";"Moderiert";"Sehr niedrig";"Sehr hoch";""
"2026-12-17T09:00:00.000Z";"1";"Skala";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:02:00.000Z";"3";"4,3333";"2";"2";"0";"0";"";"";"";"";"";"";"";"Moderiert";"Sehr niedrig";"Sehr hoch";""
"2026-12-17T09:00:00.000Z";"1";"Skala";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:02:00.000Z";"3";"4,3333";"3";"3";"1";"33";"";"";"";"";"";"";"";"Moderiert";"Sehr niedrig";"Sehr hoch";""
"2026-12-17T09:00:00.000Z";"1";"Skala";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:02:00.000Z";"3";"4,3333";"4";"4";"0";"0";"";"";"";"";"";"";"";"Moderiert";"Sehr niedrig";"Sehr hoch";""
"2026-12-17T09:00:00.000Z";"1";"Skala";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:02:00.000Z";"3";"4,3333";"5";"5";"2";"67";"";"";"";"";"";"";"";"Moderiert";"Sehr niedrig";"Sehr hoch";""
```

## 7. Datenschutz und Betrieb

| Empfänger | Mögliche Daten |
| --- | --- |
| Statischer Webhost | Übliche HTTP-Anfragedaten wie IP-Adresse, Zeitpunkt, Pfad und Browserinformationen |
| PeerJS Cloud | Verbindungsmetadaten, Peer-IDs, Angebote, Antworten zum Verbindungsaufbau und ICE-Kandidaten |
| Google STUN | Netzwerkadresse und STUN-Anfragen zur Adresssuche |
| Moderationsbrowser | Anwendungsdaten im Klartext am Endpunkt, einschließlich Eingaben vor der Freigabe und zufälliger Kennungen |
| Andere Teilnehmende | Freigegebenes Q&A, gegebenenfalls sichtbare Ergebnisdaten nach eigener Abgabe, eigene Quizpunkte und bei einer Bestenliste Quiznamen und Punktestände |
| Videoanbieter | Bei manuellem Laden eines Videos die Verbindungsdaten des abrufenden Geräts |
| Personen im Raum | Sichtbarer Bildschirm und hörbare Tonfolgen. Die Inhalte einer laufenden Präsentation können fotografiert oder aufgenommen werden. |

**Sicherheit und Verfügbarkeit.** Echo bietet informelle Teilnahme ohne Nutzerkonto. Eine Kennung belegt weder Identität noch Einmaligkeit. Anderen Parteien zugängliche Links können weitergegeben werden. Öffentliche Vermittlungsdienste haben in diesem Aufbau keine zugesicherte Verfügbarkeit. Bei Geräteisolation, Firewalls oder schwierigen NAT-Kombinationen kann WebRTC ohne TURN scheitern.

| Störung | Verhalten |
| --- | --- |
| Signalisierung vorübergehend weg | Echo versucht den Verbindungsaufbau erneut. Bestehende Direktverbindungen können weiterlaufen. |
| Einzelner Tab verliert die Verbindung | Der Tab versucht erneut beizutreten. Mit derselben Kennung kann der Host die Antwort und im Fragebogen die zuletzt besuchte Seite zurückgeben. |
| Kein WebRTC beim Beitritt | Für die unterstützten Formate steht die manuelle Tonübertragung bereit. Das Mikrofon der Moderation muss aktiv sein. |
| Pop-up blockiert | Zweites Fenster für die Seite erlauben und **Bühne öffnen** erneut wählen. Nur dieses Fenster mit dem Publikum teilen. |
| Speicher gesperrt oder voll | Das Archiv ist nicht verfügbar. Solange der Arbeitstab offen bleibt, können Ergebnisse exportiert werden. |
| Arbeitstab geschlossen oder neu geladen | Die Live-Sitzung ist beendet. Eine neue Sitzung erhält einen neuen QR-Code. Ein Bericht ersetzt keinen laufenden Host. |

### Zugangsgrenzen

Der WebRTC-Host fordert bei einem Zugangscode und bei der Mitmoderation eine Antwort auf eine zufällige Herausforderung an. Die Implementierung verwendet PBKDF2 mit SHA-256, 150.000 Iterationen und einem aus Raum und Zufallswert gebildeten Salt. Der Code steht nicht im Teilnahme-QR. Bei aktiviertem Zugangscode ist der akustische Weg ausgeschaltet. Wähle einen langen, individuellen Code. Kurze Codes können erraten werden. Das Verfahren ist kein Identitätsnachweis und wurde nicht unabhängig sicherheitsgeprüft.

Der vollständige geheime Mitmoderationslink genügt zur Ausübung dieser Rolle. Er kann in der Browserhistorie stehen. Beim Widerruf werden die Berechtigung und alle aktiven Moderationsverbindungen aufgehoben. Lokale Kopien bereits sichtbarer Inhalte bleiben möglich.

Die unabhängige Team-API nutzt persönliche Schlüssel oder eine [abgesicherte Proxy-Identität](server/README.md). Eine dauerhafte Umfrage speichert alle abgeschickten Einzelantworten in SQLite. Ausgewählte Texte erreichen das lokale Modell nur über den optionalen Teamserver. [Externe Plattformen](integrations/README.md) erhalten bei Nutzung der jeweiligen Integration Verbindungsdaten und die ausdrücklich übergebenen Inhalte.

## Technische Referenzen

- [PeerJS](https://peerjs.com/docs/) und [WebRTC-Verbindungsaufbau bei MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity)
- [WebRTC-Datenkanäle](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels) und [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- [BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API), [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) und [sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)
- [Three.js](https://threejs.org/docs/), [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) und [Manrope](https://github.com/googlefonts/manrope)
