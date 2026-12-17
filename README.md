# Echo

**[Echo im Browser öffnen](https://godmodeai2025.github.io/Echo/)**

Mit Echo stellst du einer Gruppe Fragen auf einer Skala von 1 bis 5. Alle scannen denselben QR-Code einmal. Auf der Präsentation siehst du die Verteilung der Stimmen und den Durchschnitt in Echtzeit. Ein Konto oder eine Installation brauchst du dafür nicht.

[Technische Dokumentation mit Architektur, Datenflüssen und Protokollbeispielen](ARCHITEKTUR.md)

## Eine Abstimmung durchführen

1. **Vorbereiten.** Ersetze die Beispielfrage, füge weitere Fragen hinzu und sortiere sie mit den Pfeilen. Die Skala reicht von 1 (sehr niedrig) bis 5 (sehr hoch). Mit **Entwurf speichern** kannst du einen Fragenkatalog in diesem Browser ablegen und später wieder laden.
2. **Einladen.** Öffne Echo auf dem Präsentationsgerät und wähle **Sitzung starten**. Klicke zum Vergrößern auf den QR-Code oder kopiere den Link. Lass den Tab während der ganzen Sitzung geöffnet.
3. **Abstimmen.** Die Teilnehmenden scannen den Code, wählen einen Wert und tippen auf **Abstimmen**. Der Empfang wird auf dem Handy bestätigt. Pro Frage zählt die letzte eingegangene Stimme derselben Tab-Kennung.
4. **Präsentieren.** Das Symbol oben rechts in der Live-Ansicht vergrößert das Diagramm. Mit Esc verlässt du den Präsentationsmodus. **Nächste Frage** wechselt auf allen verbundenen Geräten zur nächsten Runde. Nach der letzten vorbereiteten Frage kannst du spontan eine weitere stellen.
5. **Auswerten.** Wähle **Beenden** und exportiere die Ergebnisse als CSV oder JSON. Der Export funktioniert auch ohne eingeschaltete Speicherung. Beispieldaten dienen nur zur Vorschau.

## Wenn die Direktverbindung fehlt

Für den Verbindungsaufbau brauchen die Geräte Internet. Ein gemeinsames WLAN mit erlaubten Direktverbindungen ist günstig. Geräteisolation in Gastnetzen, Firewalls oder VPNs können die Verbindung verhindern.

Im selben Raum kann zusätzlich **Audio** genutzt werden. Aktiviere auf dem Präsentationsgerät **Mikrofon starten** und erlaube den Zugriff. Auf dem Handy öffnest du **Per Ton abstimmen**. Ohne WebRTC liest du die Frage auf der Präsentation ab und gibst die angezeigte Fragenummer ein. Trenne Kopfhörer und sende einzeln. Prüfe, ob die vierstellige Kennung auf der Präsentation erscheint. Wiederhole die Übertragung bei Bedarf näher am Mikrofon.

Die kurze Tonfolge ist hörbar und unverschlüsselt. Umgebungsgeräusche und gleichzeitig gesendete Töne können den Empfang stören. Echo kann Stimmen gleichzeitig über WebRTC und Audio empfangen. Beide Wege verwenden im selben Tab dieselbe Kennung.

## Was wird gespeichert?

| Ort | Inhalt |
| --- | --- |
| Arbeitsspeicher der Präsentation | Laufende Sitzung, aktuelle Stimmen nach zufälliger Kennung und zusammengefasste Ergebnisse der bisherigen Fragen. Neuladen beendet die Sitzung. |
| Tab auf dem Handy | Eine zufällige Kennung pro Sitzung in `sessionStorage`, sofern verfügbar. So lässt sich eine Stimme nach einem Neuladen im selben Tab ändern. |
| Lokaler Browser der Präsentation | Auf Wunsch ein Fragenentwurf und ein Archiv mehrerer Sitzungen in IndexedDB. Die Ergebnisspeicherung ist anfangs ausgeschaltet. |
| Archiv und Export | Fragetexte, Zeitpunkte, Anzahl der Stimmen, Durchschnitt und Häufigkeiten der Werte 1 bis 5. Keine Teilnehmerkennungen oder Tonaufnahmen. |

**Ergebnisse lokal speichern** sichert auch die bisherigen Fragen der laufenden Sitzung. Ausschalten beendet weitere Aktualisierungen. Gespeicherte Auswertungen kannst du unter **Auswertung → Lokales Archiv** öffnen, exportieren oder einzeln löschen. Das Archiv stellt keine Live-Verbindung wieder her.

Lokale Daten sind an Browserprofil und Web-Origin gebunden. Andere Seiten unter derselben Origin können grundsätzlich auf denselben Browserspeicher zugreifen. Beim Löschen der Websitedaten oder Schließen privater Browsersitzungen können Daten verloren gehen. Exportiere wichtige Ergebnisse vor dem Schließen.

- **CSV** enthält eine Zeile pro Frage. Die Datei verwendet UTF-8 mit BOM, Semikolon als Trennzeichen und Dezimalkomma. Formelähnliche Fragetexte erhalten ein vorangestelltes Apostroph.
- **JSON** enthält die Skala und alle Runden. Das Array `verteilung` listet die Häufigkeiten für 1, 2, 3, 4 und 5 in dieser Reihenfolge auf. Bei einer Frage ohne Stimmen ist der Durchschnitt `null`.

## Verbindung und Grenzen

Die öffentliche [PeerJS Cloud](https://peerjs.com/) vermittelt die WebRTC-Verbindung. Google STUN hilft bei der Adresssuche. Diese Dienste erhalten Verbindungsdaten wie IP-Adressen. Fragen und Stimmen werden über verschlüsselte WebRTC-Datenkanäle direkt zwischen den Browsern ausgetauscht. Echo konfiguriert keinen TURN-Relayserver. Beim Aufruf erhält der Webhost die üblichen HTTP-Anfragedaten. Die Raumkennung steht im URL-Fragment hinter `#`.

Wer den Teilnahmelink kennt, kann abstimmen. Neue Tabs oder andere Geräte können weitere Kennungen erhalten. Tonfolgen lassen sich nachbilden. Echo eignet sich für informelle Umfragen, nicht für geheime oder verbindliche Wahlen.

## Selbst bereitstellen

Die Anwendung besteht aus [index.html](index.html). Lege die Datei auf einer statischen HTTPS-Website ab, die für alle Geräte erreichbar ist. Für GitHub Pages wählst du unter **Settings → Pages** den Branch `main` und das Stammverzeichnis `/ (root)`. Ein Build-Schritt entfällt. Beim Öffnen über `file://` oder `localhost` kann ein anderes Gerät den lokalen Link nicht aufrufen.

Die Datei enthält [Three.js](https://threejs.org/), [PeerJS](https://peerjs.com/), [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) und die Schrift [Manrope](https://github.com/sharanda/manrope). Ohne WebGL zeigt Echo ein einfaches Balkendiagramm. Die Lizenzhinweise der eingebetteten Komponenten stehen in der HTML-Datei.

## Lizenz

[MIT](LICENSE)
