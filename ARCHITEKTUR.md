# Echo – Architektur und Datenflüsse

**[Echo öffnen](https://godmodeai2025.github.io/Echo/) · [Bedienung und Formatübersicht](README.md) · [Quelltext](index.html)**

Echo verbindet die Präsentation direkt mit den Teilnehmenden. Die Sitzungsleitung wählt aus 23 Frage- und Folienformaten. Der Browser der moderierenden Person prüft die Eingaben, berechnet Ergebnisse und verwaltet die Sitzung. Der QR-Code gilt für alle Folien.

Für den Betrieb braucht Echo eine gemeinsam erreichbare HTTPS-Adresse. Ein statischer Webhost wie GitHub Pages genügt. Die öffentliche PeerJS Cloud und ein STUN-Dienst helfen beim Aufbau der Direktverbindungen. Für die Auswertung braucht Echo weder einen eigenen Anwendungsserver noch eine zentrale Datenbank.

| Frage | Kurzantwort |
| --- | --- |
| Wer sieht die Ergebnisse? | Die Präsentation zeigt das Gesamtergebnis. Jedes verbundene Handy erhält die aktuelle Folie und die eigene Antwort. Freigegebene Beiträge, Quizstände und optional geteilte Ergebnisse können hinzukommen. |
| Wie kommt eine Stimme an? | Über einen verschlüsselten WebRTC-Datenkanal. Bei der klassischen Skala 1–5 auch als hörbare Tonfolge vom Handy zum Präsentationsmikrofon. |
| Was bleibt nach dem Neuladen? | Im Präsentationsbrowser bleiben ausdrücklich gespeicherte Entwürfe und Berichte erhalten. Die Live-Sitzung endet. |
| Was bedeutet „gezählt“? | Der Präsentationstab hat die Antwort für die aktuelle Runde übernommen. Eine dauerhafte Speicherung ist ein eigener Vorgang. |

[Systemaufbau](#1-systemaufbau) · [Komponenten](#2-komponenten) · [WebRTC](#3-webrtc) · [Audio](#4-audio) · [Auswertung](#5-auswertung) · [Speicherung und Export](#6-speicherung-und-export) · [Datenschutz und Betrieb](#7-datenschutz-und-betrieb)

## 1. Systemaufbau

Bei drei verbundenen Handys hält die Präsentation drei direkte Datenkanäle. Die Handys müssen sich untereinander weder kennen noch verbinden. Diese **Sterntopologie** macht die Präsentation zum gemeinsamen Bezugspunkt für die aktive Frage, den Empfang und die Auswertung.

```mermaid
flowchart TB
    Web["Statischer HTTPS-Webhost"]
    Signal["PeerJS Cloud"]
    Stun["Google STUN"]
    Web -->|index.html| Clients
    Signal <-.->|Signalisierung| Clients
    Stun <-.->|Adresssuche| Clients
    subgraph Clients["Echo im Browser"]
        direction TB
        Mobile["Handy der teilnehmenden Person"]
        Host["Präsentationsbrowser"]
        Mobile <-->|WebRTC-Datenkanal| Host
        Mobile -->|Optionaler Ton im Raum| Host
    end
    Host --> View["Live-Diagramm"]
    Host --> Local["Optionales lokales Archiv"]
    Host --> Files["CSV und JSON"]
```

Die gestrichelten Verbindungen helfen den Browsern, einander zu erreichen. Die durchgezogenen Pfeile zeigen das Laden der Anwendung, die direkten Datenwege und die Ausgabe. Die Audioverbindung funktioniert nur vom Handy zur Präsentation.

## 2. Komponenten

HTML, CSS, JavaScript, die Schrift Manrope und die Bibliotheken sind in einer Datei eingebettet. Die folgende Übersicht ordnet die Aufgaben den Funktionen im Anwendungsteil der Datei zu.

| Baustein | Technologie und Einstieg im Code | Aufgabe |
| --- | --- | --- |
| Vorbereitung und Sitzungssteuerung | JavaScript, DOM, `setupPlan()`, `showSlide()` | Folien konfigurieren, Entwurf verwalten, Runde wechseln und Sitzung beenden |
| Einladung | Web Crypto, QR Code Generator 1.4.4, `token()`, `invite()` | Zufällige Raumkennung erzeugen und den Teilnahmelink als SVG-QR-Code anzeigen |
| Verbindungsaufbau | PeerJS 1.5.5, `launch()`, `connect()`, `recover()` | Browser beim Vermittlungsdienst anmelden, Datenkanal öffnen und nach Abbrüchen erneut verbinden |
| Nachrichten | WebRTC DataChannel, `accept()`, `message()` | Kennung zuordnen, Frage mitteilen, Antwort prüfen und Empfang bestätigen |
| Audio | Web Audio API, `transmit()`, `Decoder`, `receive()` | Werte in Töne umwandeln, Mikrofon lokal auswerten und gültige Pakete übernehmen |
| Ergebnisberechnung | JavaScript-`Map`, `render()`, `snapshot()` | Gültige Antworten je Kennung erfassen und den Bericht aktualisieren |
| Visualisierung | DOM, CSS, Three.js r160, `chart()`, `paint()`, `summaryView()` | Eingaben formatspezifisch darstellen, Diagramme und Berichte erzeugen |
| Persistierung und Export | IndexedDB, `save()`, `showArchive()`, `downloadReport()` | Lokale Berichte verwalten und CSV- oder JSON-Dateien erzeugen |

### Folienmodell

Die Skripte `echo-model` und `echo-app` in der HTML-Datei teilen sich ein Datenmodell. `formats` ordnet jedem Typ eine Bezeichnung, eine Beispielfrage und die verfügbaren Ansichten zu. `make()` erzeugt Standardwerte. `validate()` prüft die Konfiguration. Die Vorschau und die Teilnehmeransicht verwenden dieselbe Eingabefunktion `ballot()`. `accepts()` kontrolliert Antworten sowohl auf dem Handy als auch vor der Übernahme in die Präsentation. `results()` berechnet die typabhängige Auswertung.

| Beispiel | Wert im Datenkanal | Prüfung am Präsentationsgerät |
| --- | --- | --- |
| Einzelwahl | `1` | Index der zweiten Option, beginnend bei 0 |
| Mehrfachwahl oder Rangfolge | `[2,0]` | Erlaubte Indizes, keine Wiederholung, Auswahlgrenze |
| Punkte | `[25,60,15]` | Eine ganze Zahl je Option, Summe 100 |
| Skalenmatrix | `[3,null,5]` | Wert im Bereich, ausgelassene Aussage nur bei aktivierter Option |
| Koordinaten | `[[2,7],[9,4]]` | Ein Paar innerhalb der Achsen je Option |
| Bildmarkierung | `[42.5,31]` | Prozentwerte im Bild, Ursprung oben links |
| Kurzformular oder Umfrage | `["Beispiel","a@example.org"]` | Je Feld eigener Typ und Pflichtstatus |

### Vier Kennungen mit unterschiedlichen Aufgaben

| Kennung | Verwendung |
| --- | --- |
| Raumkennung `room` | 16 Zufallsbytes, dargestellt als 32 Hex-Zeichen. Die Präsentation registriert sich bei PeerJS unter `echo-<room>`. |
| Peer-ID des Handys | `v-` mit einer neuen Zufallskennung für den Verbindungsaufbau. Sie kann sich beim Wiederverbinden ändern. |
| Tab-Kennung `identity` | 16 Zufallsbytes pro Teilnahmetab und Raum. Die ersten acht Hex-Zeichen bilden den gemeinsamen Schlüssel für WebRTC und Audio. |
| Bericht-ID `sessionReport.id` | Unabhängige Zufallskennung für den lokalen Archivdatensatz. Echo lässt sie beim Export weg. |

## 3. WebRTC

WebRTC (Web Real-Time Communication) stellt im Browser die Verbindung für den direkten Austausch von Daten bereit. PeerJS vereinfacht die Einrichtung dieser Verbindung. Echo überträgt strukturierte Nachrichten einschließlich der vom Präsentationsgerät lokal verkleinerten Bilder. Das optionale Mikrofon gehört ausschließlich zum separaten Tonverfahren.

### Warum ein einziger Scan genügt

Öffnet jemand die Seite ohne Teilnahmelink, startet Echo in der Moderationsansicht. Die Präsentation erzeugt beim Laden eine Raumkennung. Beim Sitzungsstart baut `invite()` aus der Seitenadresse einen Link. Es entfernt vorhandene URL-Parameter und setzt das Fragment hinter dem Zeichen `#`. Der folgende Beispiellink enthält eine fiktive Raumkennung.

```text
https://example.org/Echo/#join=a17c5193e50c4abba7069b765b5a422f
```

Der Browser schickt das Fragment bei der HTTP-Anfrage nicht an den Webhost. Das JavaScript auf dem Handy liest es aus und erkennt daran die Teilnehmerrolle. **Die Raumkennung ist dem Vermittlungsdienst bekannt**, weil sie Teil der Peer-ID der Präsentation ist. Der QR-Code enthält weder Fragetext noch Antworten.

PeerJS übermittelt über einen gesicherten WebSocket zu `0.peerjs.com:443` die Verbindungsangebote, Antworten und möglichen Netzwerkadressen. Dadurch kann das Handy die für WebRTC erforderliche Antwort automatisch zurückgeben. Die moderierende Person muss keinen Code scannen.

Die Browser prüfen mit **ICE** (Interactive Connectivity Establishment), welche Netzwerkroute funktioniert. **STUN** (Session Traversal Utilities for NAT) hilft dabei, die von außen sichtbare Adresse und den Port zu ermitteln. Echo verwendet `stun:stun.l.google.com:19302`. Ein **TURN**-Server (Traversal Using Relays around NAT), der Nutzdaten bei gescheiterter Direktverbindung weiterleiten könnte, ist in Echo nicht konfiguriert.

```mermaid
sequenceDiagram
    participant H as Präsentation
    participant S as PeerJS Cloud
    participant T as Handy
    H->>S: Raum als Peer registrieren
    H-->>T: QR-Code mit Teilnahmelink zeigen
    T->>S: Verbindungsangebot für den Raum
    S->>H: Angebot zustellen
    H->>S: Verbindungsantwort
    S->>T: Antwort zustellen
    Note over H,T: ICE prüft die Routen mit STUN-Unterstützung
    Note over H,T: Direkter verschlüsselter Datenkanal steht
    T->>H: hello mit Tab-Kennung
    H->>T: question mit Runde, Frage und eigenem Wert
    T->>H: vote mit Runde und Wert
    H->>H: Prüfen und zählen
    H->>T: ack mit Runde und Wert
    opt Nächste Frage
        H->>T: question für die folgende Runde
    end
    H->>T: finished beim Beenden
```

### Nachrichten im direkten Datenkanal

Echo verwendet einen zuverlässigen WebRTC-Datenkanal mit der binären Serialisierung von PeerJS. Diese unterstützt die Aufteilung großer Nachrichten. Die Browser verschlüsseln den Kanal über DTLS. Die alte Einzelversion und die neue Mehrformatversion verwenden unterschiedliche Nachrichtenstrukturen. Alle Geräte sollten vor der Sitzung dieselbe Fassung laden.

| Richtung | Nachricht | Inhalt |
| --- | --- | --- |
| Handy → Präsentation | `hello` | Tab-Kennung. Eine ältere Verbindung desselben Schlüssels wird ersetzt. |
| Präsentation → Handy | `question` | Foliennummer, öffentliche Konfiguration, eigener Wert oder `null`, aktueller Zustand |
| Handy → Präsentation | `vote` | Foliennummer und typabhängiger Wert, beim Quiz zusätzlich ein optionaler Anzeigename |
| Präsentation → Handy | `ack` | Bestätigung der Übernahme in die aktuelle Runde |
| Präsentation → Handy | `state` | Eingabesperre, Restzeit, Freigaben, ggf. Auflösung, ausgewählte Ergebnisse und Bestenliste |
| Handy → Präsentation | `react` | Bewertung eines veröffentlichten Beitrags auf der aktiven Folie |
| Beide Richtungen | `audience`, `audienceAck`, `feed` | Sitzungsweite Publikumsfragen, Empfangsbestätigung und freigegebene Liste |
| Präsentation → Handy | `finished` | Ende der Sitzung |

`publicQuestion()` entfernt Lösungsschlüssel und Zielbereiche vor dem Versand auch aus Unterfragen. Die Präsentation prüft Foliennummer, Verbindungszuordnung und Freigabe. Bei veralteten Eingaben sendet sie den aktuellen Stand. `record()` prüft außerdem Frist und Antwortformat. Das Ergebnis des Kurzformulars lässt sich nicht an die Gruppe übertragen.

## 4. Audio

Für die klassische Skala 1–5 ist Audio ein zweiter, parallel nutzbarer Eingang. Beim Wechsel zu anderen Formaten wird das Mikrofon gestoppt. Das Handy spielt die Tonfolge erst nach einem Tipp auf **Ton senden** ab. Auf dem Präsentationsgerät aktiviert die Moderation das Mikrofon und erteilt dem Browser die Berechtigung. Ohne WebRTC lesen die Teilnehmenden die Frage auf der Präsentation und geben die Foliennummer am Handy ein.

```mermaid
flowchart TD
    A["Handy kodiert Antwort"] --> B["Lautsprecher"]
    B -->|Schall im Raum| D["Mikrofon"]
    D --> E["AudioWorklet dekodiert"]
    E --> F{"Paket gültig?"}
    F -->|Ja| G["Stimme setzen"]
    F -->|Nein| I["Verwerfen"]
```

### Aufbau einer Tonfolge

Für die Beispielkennung aus Abschnitt 3 ändert das Handy seine Antwort in Runde 1 von 4 auf 5. `packetFor()` erzeugt das Paket `a17dd4c3b2a15b2`.

| Feld | Beispiel | Herleitung |
| --- | --- | --- |
| Rundenkennung | `a17d` | Erste vier Hex-Zeichen des Raums `a17c` plus Rundennummer 1, modulo 65.536 |
| Stimmschlüssel | `d4c3b2a1` | Erste acht Hex-Zeichen derselben Tab-Kennung wie bei WebRTC |
| Wert | `5` | Gewählte Antwort |
| CRC-8 | `b2` | Prüfsumme der vorangehenden 13 Hex-Zeichen zur Erkennung von Übertragungsfehlern |

`transmit()` stellt zwei Starttöne vor die 15 Datensymbole. Jedes Symbol belegt 100 Millisekunden. Eine Folge dauert damit ungefähr **1,7 Sekunden**. Der Symbolwert bestimmt die Frequenz nach der Formel `880 Hz + 125 Hz × Symbolwert`. Die Werte 0 bis 15 stehen für Hex-Zeichen, 16 und 17 markieren den Start.

Ein **AudioWorklet** verarbeitet das Mikrofonsignal unabhängig von der Benutzeroberfläche. Darin misst der `Decoder` mit dem Goertzel-Verfahren alle 20 Millisekunden die Signalstärke der 18 möglichen Frequenzen. Für ein Symbol müssen mindestens drei von vier ausgewerteten Zeitfenstern übereinstimmen. `receive()` kontrolliert anschließend Format, Rundenkennung, Wert und Prüfsumme. Nur ein gültiges Paket gelangt in die Zählung.

Die Präsentation zeigt hier **„Ton #B2A1 empfangen“**. Bei einer offenen WebRTC-Verbindung übermittelt sie zusätzlich den aktuellen Wert an diesen Tab. Bei reinem Audio ist die sichtbare Kennung die einzige Empfangsbestätigung. Das Mikrofon wird lokal ausgewertet. Echo legt keine Tonaufnahme an.

## 5. Auswertung

### Wie beide Übertragungswege zusammenlaufen

Die Präsentation verwaltet zwei getrennte Zuordnungen. `people` enthält aktive WebRTC-Verbindungen. `votes` enthält die Stimme je Schlüssel in der aktuellen Runde. Eine unterbrochene Verbindung entfernt die bereits gezählte Stimme nicht. Umgekehrt kann eine Audiostimme auch ohne WebRTC-Verbindung vorliegen. **Verbundene Geräte und abgegebene Stimmen können daher unterschiedliche Zahlen sein.**

```mermaid
flowchart TD
    W["Geprüfte WebRTC-Stimme"] --> V["votes.set mit Schlüssel und Wert"]
    A["Geprüfte Audiostimme"] --> V
    V --> R["render aktualisiert die Live-Ansicht"]
    V --> S["snapshot berechnet den Rundenbericht"]
    S --> M["Sitzungsbericht im Arbeitsspeicher"]
    M -->|Speicherung aktiviert| D[("IndexedDB")]
    M -->|Direkter Export| X["CSV oder JSON"]
    D -->|Export aus dem Archiv| X
```

### Regeln für die Formate

- Antworten lassen sich bis zur Sperre ändern. Bei einer Quizfrage gilt der erste akzeptierte Versuch. Die Uhr der Präsentation entscheidet über das Zeitlimit. Richtige Antworten zählen 1.000 Punkte, mit Zeitbonus und Zeitlimit zwischen 500 und 1.000. Die Rangliste bleibt beim Folienwechsel erhalten.
- Bei einer Rangfolge zählt die erste Wahl so viele Punkte, wie Optionen vorhanden sind. Mit jedem weiteren Platz sinkt der Wert um eins. Bei der Punkteverteilung zählt der Mittelwert pro Option.
- Die Matrix mittelt die beiden Koordinaten getrennt. Die Punktansicht gibt alle Positionen wieder. Der Zielbereich im Bild ist ein Rechteck. Die Zahlenschätzung liefert Median, Mittelwert und sechs Klassen für das Histogramm.
- Die Wortwolke führt gleich geschriebene Begriffe unabhängig von der Großschreibung zusammen. Sie zeigt maximal 150 Begriffe an. Die Liste und der Export enthalten auch die übrigen.
- Für Textbeiträge verwaltet die Präsentation Freigabe, Thema, Reaktionen und Antworten. Zurückgehaltene und entfernte Beiträge fehlen in veröffentlichten Listen und im Bericht. Eine separate Liste für durchgehende Publikumsfragen bleibt über Folienwechsel erhalten.
- Beim Kurzformular enthält die Auswertung die einzelnen Datensätze für den Export. Die Oberfläche zeigt die Anzahl. Bei einer Umfrage berechnet die Präsentation die Ergebnisse pro Unterfrage.

### Beispiel mit drei Teilnehmenden auf der Skala 1–5

| Ereignis | Aktuelle Werte | Stimmen | Durchschnitt |
| --- | --- | ---: | ---: |
| Tab A stimmt per WebRTC mit 4 ab | 4 | 1 | 4,0 |
| Tab B stimmt mit 3 ab | 4, 3 | 2 | 3,5 |
| Tab C stimmt mit 5 ab | 4, 3, 5 | 3 | 4,0 |
| Tab A sendet per Ton den neuen Wert 5 | 5, 3, 5 | 3 | 4,3 |

Beide Eingänge führen für Tab A dieselbe Operation aus, zuletzt `votes.set("d4c3b2a1", 5)`. Der neue Wert ersetzt die 4. Entscheidend ist die Reihenfolge, in der gültige Antworten bei der Präsentation eintreffen.

Die Verteilung lautet nun `[0, 0, 1, 0, 2]`. Die fünf Einträge zählen die Stimmen für 1, 2, 3, 4 und 5. Der Mittelwert ergibt sich aus `(3 × 1 + 5 × 2) / 3 = 13 / 3`. Die Live-Ansicht zeigt **4,3**, der Bericht speichert **4,3333**. Ohne Stimmen zeigt Echo einen Strich und speichert `null`.

### Was die Säulen darstellen

`render()` teilt jede Häufigkeit durch die größte Häufigkeit der Runde, mindestens durch 1. Im Beispiel erreicht Wert 5 die volle Höhe und Wert 3 die halbe Höhe. Die höchste Säule markiert die häufigste Antwort. Ihre Höhe entspricht daher keiner festen Prozentzahl aller Stimmen. Die absoluten Anzahlen stehen darunter.

Three.js zeichnet fünf Zylinder mit orthografischer Kamera und Beleuchtung. Eine Änderung der Höhe dauert bis zu 450 Millisekunden. Bei reduzierter Bewegung erfolgt die Aktualisierung sofort. Ohne WebGL zeigt Echo CSS-Balken. Die Vorschau mit Beispieldaten ändert ausschließlich die Anzeige.

### Rundenwechsel und Ende

Bei **Nächste Folie** leert `showSlide()` die aktuellen Einzelstimmen, legt den ersten Stand der neuen Runde an und sendet die Frage an die verbundenen Handys. Der bisherige Rundenbericht bleibt erhalten. Raum, QR-Code und bestehende Kanäle bleiben gleich.

**Beenden** sperrt weitere Eingaben, stoppt das Mikrofon und informiert verbundene Handys. Die Auswertung bleibt im Präsentationstab verfügbar. Ein Neuladen oder Schließen des Tabs beendet die laufende Sitzung. Aus dem Archiv kann man Berichte erneut öffnen und exportieren, jedoch keine Verbindung wiederherstellen.

## 6. Speicherung und Export

| Daten | Speicherort | Lebensdauer |
| --- | --- | --- |
| Fragenplan, Verbindungen und aktuelle Stimmen | Arbeitsspeicher der Präsentation | Aktuelle Seite. Beim Fragenwechsel leert Echo die Stimmenliste. |
| Tab-Kennung | Handy, `sessionStorage` unter `echo-<room>` | Normalerweise bis zum Ende der Tab-Sitzung. Bei blockiertem Speicher bleibt die Kennung nur bis zum Neuladen erhalten. |
| Fragenentwurf | IndexedDB, Schlüssel `draft` | Nach **Entwurf speichern** bis zum Ersetzen, Löschen oder Verlust der Browserdaten |
| Berichte im Arbeitsspeicher | `sessionReport.runden` | Bis zum Neuladen oder Schließen der Präsentation |
| Optionales Archiv | IndexedDB, zufällige Bericht-ID | Bis zum Löschen des Berichts oder der Browserdaten bzw. bis der Browser Speicher freigibt |
| Export | Lokale CSV- oder JSON-Datei | Unabhängig vom Browserarchiv, bis die Datei gelöscht wird |

Die Datenbank heißt `EchoHybridReports` (Version 1). Der Objektspeicher `sessions` verwendet `id` als Schlüssel. Der Entwurf enthält `{id: "draft", items: [...]}`. Ein archivierter Bericht enthält `id`, `start`, `runden` und ggf. `publikumsfragen`. Alte Entwürfe mit Textzeilen werden beim Laden in klassische Skalenfragen umgewandelt. Ältere Ergebnisberichte behalten ihre Fünferverteilung. Die einzelnen Zuordnungen aus `votes` und `people` bleiben außerhalb des Berichts.

Die Speicherung der Ergebnisse ist **standardmäßig ausgeschaltet**. Ein gespeicherter Fragenentwurf schaltet sie nicht automatisch ein. Aktivierst du sie später, übernimmt Echo auch die bisherigen Runden der laufenden Sitzung. `save()` führt die Schreibvorgänge nacheinander aus und überspringt überholte, noch wartende Stände. Das Archiv enthält den zuletzt erfolgreich gespeicherten Stand einer Sitzung. Es führt kein Protokoll jeder Stimmenänderung.

> **Warte vor dem Schließen auf „Lokal gespeichert“.** Eine Bestätigung auf dem Handy sagt nichts über den Abschluss der IndexedDB-Transaktion aus. Bei einem Speicherfehler schaltet Echo die Speicherung aus und zeigt einen Hinweis. Exportiere dann vor dem Neuladen.

### JSON und CSV

JSON enthält in Version 2 je Runde die Felder `typ`, `folie` und `ergebnis`. Die Konfiguration in `folie` beinhaltet auch hinterlegte Lösungen und Bilder. Je nach Format enthält `ergebnis` Häufigkeiten, Punkte, Positionen, Quizstände, veröffentlichte Beiträge, Unterfragen oder Formulardatensätze. Bei der klassischen Skala bleiben `durchschnitt` und `verteilung` erhalten. Das folgende Beispiel zeigt die gemeinsamen und klassischen Felder als Auszug.

### Auszug aus dem JSON-Export

Die Zahlen entsprechen dem Beispiel aus Abschnitt 5. Die Zeitpunkte sind fiktiv und in UTC angegeben. `stand` bezeichnet den Zeitpunkt der letzten Aktualisierung der Runde.

```json
{
  "start": "2026-12-17T09:00:00.000Z",
  "version": 2,
  "skala": [1, 2, 3, 4, 5],
  "runden": [
    {
      "nummer": 1,
      "frage": "Wie hoch ist deine Motivation heute?",
      "stand": "2026-12-17T09:00:42.000Z",
      "stimmen": 3,
      "durchschnitt": 4.3333,
      "verteilung": [0, 0, 1, 0, 2]
    }
  ]
}
```

### Erste elf Spalten der klassischen Skala in der CSV-Datei

```csv
"Sitzungsbeginn (UTC)";"Runde";"Frage";"Stand (UTC)";"Stimmen";"Durchschnitt";"Wert 1";"Wert 2";"Wert 3";"Wert 4";"Wert 5"
"2026-12-17T09:00:00.000Z";"1";"Wie hoch ist deine Motivation heute?";"2026-12-17T09:00:42.000Z";"3";"4,3333";"0";"0";"1";"0";"2"
```

`downloadReport()` erstellt die Datei im Browser als `Blob`. CSV verwendet UTF-8 mit BOM und Semikolon. Der Durchschnitt in der Basisspalte verwendet ein Dezimalkomma. Die zusätzlichen Spalten heißen Typ, Eintrag, Wert und Datensatz. Bei strukturierten Ergebnissen bezeichnet Eintrag den Feldpfad. Bei Kurzformularen verbindet die Datensatznummer die Eingaben einer Person innerhalb der Runde. Formelähnliche Felder erhalten zur Vorsicht ein Apostroph. Beide Exporte enthalten weder Raum- und Tab-Kennungen noch die lokale Bericht-ID. Der Export funktioniert auch bei deaktiviertem Archiv.

## 7. Datenschutz und Betrieb

### Wer kann welche Daten sehen?

| Empfänger | Sichtbare Daten im vorgesehenen Betrieb |
| --- | --- |
| Statischer Webhost | Angeforderter Pfad und übliche HTTP-Verbindungsdaten wie IP-Adresse und Browserinformationen. Das URL-Fragment bleibt beim Seitenabruf im Browser. |
| PeerJS Cloud | Peer-IDs einschließlich der Raumkennung, Signalisierungsnachrichten und Netzwerkdaten für den Verbindungsaufbau |
| Google STUN | Netzwerkadresse, Port und STUN-Anfragen zur Adressbestimmung |
| Präsentationsbrowser | Folien, aktive Verbindungen, Tab-Kennungen, Quiznamen, Textbeiträge, aktuelle Einzelwerte, Formularangaben und Auswertungen |
| Verbundenes Handy | Raumkennung, aktuelle Folie, eigene Antwort, freigegebene Inhalte, ggf. Quiznamen und Verbindungsdaten der Gegenstelle |
| Videoanbieter | Beim Laden eines Videos die üblichen Verbindungsdaten des abrufenden Geräts |
| Personen im Raum | Sichtbarer Präsentationsinhalt, QR-Code und hörbare Tonfolgen. Die Töne können von Dritten aufgezeichnet und ausgewertet werden. |

Echo sendet Fragetexte und Stimmen im WebRTC-Betrieb über die direkten Datenkanäle. Die beteiligten externen Dienste bestimmen selbst, wie lange sie Verbindungsdaten aufbewahren. Die App kann deren Protokollierung nicht steuern.

**Zugriff und Aussagekraft.** Wer den Link hat, kann teilnehmen. Die Tab-Kennung dient der Wiedererkennung eines Browsers. Sie kann die Identität einer Person nicht bestätigen. Ein weiterer Tab kann eine neue Kennung erzeugen. Die Kürzung auf 32 Bit erlaubt außerdem seltene Kollisionen. Die Audio-Prüfsumme erkennt Übertragungsfehler, bietet aber keinen Schutz gegen absichtliche Manipulation. Echo eignet sich für informelle Stimmungsbilder. Für verbindliche oder geheime Wahlen fehlen Zugangskontrolle und ein verlässlicher Nachweis einer Stimme pro Person.

**Lokale Vertraulichkeit.** IndexedDB ist an Browserprofil und Origin gebunden. Die Origin besteht aus Protokoll, Hostname und Port. Verschiedene Projektpfade auf derselben GitHub-Pages-Domain können daher denselben Speicher erreichen. Berichte können einzelne Formularfelder, Schätzwerte, Positionen, Freitexte, Bilder und Namen enthalten. Bei einer Bildschirmfreigabe kann auch das Öffnen des Moderationsdialogs ungeprüfte Inhalte sichtbar machen.

### Verhalten bei Störungen

| Situation | Verhalten und sinnvolle Maßnahme |
| --- | --- |
| WebRTC baut keine Verbindung auf | Gast-WLAN, VPN oder Firewall können direkte Routen blockieren. Bei der Skala 1–5 im selben Raum das Mikrofon aktivieren und Töne einzeln senden. |
| Bestätigung bleibt aus | Nach acht Sekunden ohne `ack` versucht das Handy einen Neuaufbau. Die Präsentation meldet dabei den bereits gezählten Wert zurück. Diesen prüfen und bei Bedarf erneut abstimmen. |
| Vermittlungsdienst fällt aus | Bestehende direkte Kanäle können weiterlaufen. Neue Verbindungen und Wiederbeitritte benötigen die Vermittlung. |
| Mehrere Töne überlagern sich | Empfangskennung auf der Präsentation prüfen und die Tonfolge einzeln wiederholen. |
| Präsentation wird neu geladen | Die alte Sitzung ist beendet. Eine neue Sitzung erhält einen neuen QR-Code. Gespeicherte Auswertungen bleiben im lokalen Archiv. |
| IndexedDB ist gesperrt oder voll | Die aktuelle Auswertung kann weiterhin als CSV oder JSON heruntergeladen werden. |

Der Präsentationsbrowser hält pro verbundenem Handy einen Kanal und zählt für jede Aktualisierung die aktiven Stimmen neu aus. Eine feste Teilnehmerobergrenze ist im Code nicht definiert. Für größere Gruppen empfiehlt sich ein Probelauf mit dem vorgesehenen Gerät und WLAN.

## Technische Referenzen

- [Echo-Bedienungsanleitung](README.md) und [Anwendungscode](index.html)
- [PeerJS-Dokumentation](https://peerjs.com/docs/) und [WebRTC-Verbindungsaufbau bei MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity)
- [WebRTC-Datenkanäle](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels) und [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) und [Three.js](https://threejs.org/docs/)
