# Echo

**Ein QR-Code für die ganze Veranstaltung.** Stelle Fragen, sammle Ideen und moderiere ein Live-Quiz. Echo läuft als [einzelne HTML-Datei](index.html). Der Browser der Moderation zählt die Antworten. Alle anderen öffnen dieselbe Datei über einen gemeinsamen Link.

[Vergleich mit Slido](SLIDO-VERGLEICH.md) · [Architektur und Datenflüsse](ARCHITEKTUR.md) · [Offline-Dokumentation](ARCHITEKTUR.html) · [Testbericht](TESTS.md)

![Echo mit Fragenplan, Skala und drei Arten der Durchführung](Echo-Vorschau.png)

## In fünf Schritten zur ersten Sitzung

1. **Bereitstellen** – Lege `index.html` unter einer gemeinsamen HTTPS-Adresse ab. Zum Ausprobieren am eigenen Rechner kannst du die Datei direkt öffnen. Ein QR-Code zu `file://` oder `localhost` führt auf anderen Geräten nicht zum Rechner der Moderation.
2. **Vorbereiten** – Klicke auf eine Frage, um sie zu bearbeiten. Wähle **Frage hinzufügen** oder **Vorlagen → Alle Formate**. Über die Pfeile änderst du die Reihenfolge. **Live → Beispieldaten ansehen** erlaubt eine Vorschau. Die echte Sitzung beginnt bei Frage 1 mit leeren Ergebnissen.
3. **Durchführen** – Wähle den Ablauf und prüfe **Anzeige und Datenschutz**. Klicke auf **Sitzung starten**. Öffne mit **Bühne öffnen** das öffentliche Fenster. **Teile mit dem Publikum nur dieses Fenster.** Der Arbeitstab enthält auch den privaten Posteingang und die Auswertung.
4. **Teilnehmen** – Alle scannen denselben QR-Code einmal oder öffnen den kopierten Link. Niemand muss einen Code zurückscannen. Lass den Arbeitstab während der gesamten Sitzung geöffnet. Wiederholtes Laden dieses Tabs beendet die laufende Erhebung.
5. **Auswerten** – Prüfe die noch offenen Beiträge. Wähle **Beenden** und sichere die Ergebnisse als CSV, JSON oder über **PDF / Druck**. Export ist auch bei ausgeschaltetem Archiv möglich.

## Welcher Ablauf passt?

| Modus | Vorgehen |
| --- | --- |
| **Moderiert** | Alle sehen gleichzeitig die aktive Frage. Du kannst schließen, wieder öffnen, Zwischenergebnisse verdecken oder zeigen und zur nächsten Frage wechseln. Nach der letzten vorbereiteten Frage lässt sich spontan eine weitere ergänzen. |
| **Eigenes Tempo** | Jedes Gerät wechselt selbst mit **Zurück** und **Weiter**. Über **Ergebnisse von** bestimmst du die dargestellte Frage. Schließen sperrt nur diese Frage. **Vollständig** zählt Tabs mit einer Abgabe für jede Frage. Dieser Modus nutzt WebRTC und unterstützt alle Formate außer Quiz. |
| **Nur Q&A** | Alle landen direkt bei **Fragen & Ideen**. Du brauchst keine Abstimmungsfrage. Im Bereich **Q&A** moderierst du die Beiträge, während die Bühne die veröffentlichte Liste zeigt. |

Mit **Fragen & Ideen** kannst du Q&A auch zusätzlich zu den ersten beiden Abläufen öffnen. Die vier Vorlagen **Workshop**, **Feedback**, **Wissensquiz** und **Alle Formate** ersetzen nach Rückfrage den aktuellen Plan. **Entwurf speichern** legt einen bearbeitbaren Plan im aktuellen Browser ab. Ein neuer Entwurf ersetzt den bisherigen. Du kannst bis zu 50 Fragen vorbereiten.

## Fragetypen und Wertung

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

- **Wortwolke und Freitext** – Wähle **Beiträge prüfen**. Erst nach Freigabe erscheint der Wortlaut. Wird ein freigegebener Beitrag geändert, muss die neue Fassung erneut geprüft werden. Über **Auswertung** kannst du während der Sitzung auch frühere Runden bearbeiten.
- **Q&A** – Öffne den Posteingang und wähle **Freigeben** oder **Ablehnen**. Freigegebene Beiträge lassen sich hervorheben, beantworten, als beantwortet markieren oder entfernen. **Antworten** ermöglicht auch die Vergabe eines Themas. Die Themenfilter betreffen nur die eigene Ansicht. Auf der Bühne bleibt die vollständige öffentliche Liste.
- **Unterstützung** – Andere Teilnehmende können einen Beitrag einmal unterstützen und die Unterstützung zurücknehmen. Hervorgehobene Beiträge stehen oben. Danach stehen offene Fragen vor beantworteten, innerhalb der Gruppen entscheidet die Unterstützung. **Eingang pausieren** stoppt neue Beiträge. Bis zu zehn Einreichungen pro Tab und 200 je Sitzung sind vorgesehen.
- **Bühne** – Mit **Auf Bühne zeigen** wechselst du von der Abstimmung zu Q&A. **Abstimmung zeigen** oder der Wechsel zu **Live** bringt die Frage zurück. Die Fokusansicht im Arbeitstab vergrößert die Darstellung. Für die öffentliche Präsentation ist das eigene Bühnenfenster vorgesehen.

## Welche Daten sehen und behalten die Geräte?

Die Moderation entscheidet vor dem Start unter **Anzeige und Datenschutz**, ob sichtbare Ergebnisse nach eigener Abgabe auch auf den Handys erscheinen und ob freigegebene Beiträge im Wortlaut in Auswertung, Archiv und Exporte eingehen. Beides ist anfangs ausgeschaltet. Ein nachträgliches Verdecken oder Entfernen kann bereits gelesene Inhalte, frühere Downloads und Bildschirmfotos nicht zurückholen.

| Ort | Inhalt |
| --- | --- |
| Arbeitsspeicher der Moderation | Plan, Tab-Kennungen, eingegangene Antworten, Freigaben, Quizpunkte und Q&A. Ein Neuladen beendet die Sitzung. |
| Handy | Pro Raum eine zufällige Kennung in `sessionStorage`, soweit verfügbar. Damit kann Echo nach einem Neuladen im selben Tab die eigene Antwort zuordnen. |
| IndexedDB im Browser der Moderation | Ein Entwurf auf ausdrücklichen Wunsch. Die unabhängige Option **Ergebnisse lokal speichern** legt zusammengefasste Berichte an. Die Speicherung ist anfangs ausgeschaltet. |
| Berichte und Dateien | Fragetexte, Optionen, Zeitpunkte und Summen. Bei aktivierter Textübernahme zusätzlich freigegebene Begriffe, Freitexte, Q&A-Beiträge, Themen und Antworten der Moderation. Keine Tab-IDs, Gastnamen, personenbezogenen Ranglisten oder Tonaufnahmen. |

**Auswertung → Lokales Archiv** öffnet die gespeicherten Berichte. Du kannst sie einzeln exportieren oder löschen. Einschalten während der Sitzung erfasst auch bisherige Runden. Ausschalten beendet weitere Aktualisierungen und lässt bestehende Kopien erhalten. Das Archiv stellt keine Live-Verbindung wieder her. Andere Seiten unter derselben Web-Origin können grundsätzlich auf denselben Browserspeicher zugreifen. Beim Löschen der Websitedaten oder Schließen privater Browsersitzungen können Daten verloren gehen.

- **CSV** ist für Tabellenkalkulationen gedacht. Die Datei enthält Zeilen je Option, Skalenwert oder freigegebenem Text sowie Zusammenfassungen. UTF-8 mit BOM, Semikolon als Trennzeichen und Dezimalkomma. Ein Apostroph entschärft typische Formelanfänge.
- **JSON** bildet jede Runde mit ihren typspezifischen Ergebnissen ab. Ein Beispiel steht in der [Architektur](ARCHITEKTUR.md). Frühere 5er-Entwürfe und Berichte bleiben lesbar.
- **PDF / Druck** öffnet den Druckdialog des Browsers für die aktuelle Auswertung. Dort kannst du abhängig vom Betriebssystem „Als PDF speichern“ wählen.

## Wenn die Direktverbindung fehlt

Für den Verbindungsaufbau verwendet Echo die öffentliche [PeerJS Cloud](https://peerjs.com/) und Google STUN. Diese Dienste erhalten Verbindungsdaten wie IP-Adressen. Fragen und Antworten laufen nach Verbindungsaufbau über verschlüsselte WebRTC-Datenkanäle direkt zwischen den Browsern. Echo konfiguriert keinen TURN-Relayserver. Ein gemeinsames WLAN ist hilfreich, garantiert aber keine Verbindung. Geräteisolation, Firewalls oder VPNs können direkte Verbindungen verhindern.

Im selben Raum ist **Audio** zusätzlich für moderierte 5er-Skalen und Einfachauswahl mit bis zu fünf Optionen verfügbar. Aktiviere am Gastgebergerät **Mikrofon starten** und erlaube den Zugriff. Auf dem Handy öffnest du **Per Ton abstimmen**. Ohne WebRTC liest du die Frage auf der Bühne ab und gibst die angezeigte Fragenummer ein. Trenne Kopfhörer, sende einzeln und prüfe die vierstellige Empfangskennung auf der Bühne. Bei einer inkompatiblen Folgefrage stoppt Echo das Mikrofon. Starte es bei Bedarf erneut.

Die hörbaren Töne sind unverschlüsselt, nachahmbar und störanfällig. Wer den Einladungslink besitzt, kann teilnehmen. Neue Tabs oder Geräte können neue Kennungen erhalten. Echo eignet sich für informelle Umfragen. Für rechtsverbindliche Wahlen oder sensible personenbezogene Daten fehlen Identitätsprüfung und belastbare Geheimhaltung.

## Betrieb und Lizenz

Zum Betrieb genügt `index.html` auf einer statischen HTTPS-Website. Bei GitHub Pages wählst du **Settings → Pages → Deploy from a branch → main → / (root)**, sobald die Datei im Hauptverzeichnis des Repositorys liegt. Ein eigener Anwendungsserver, Paketmanager oder Build-Schritt entfällt.

[Three.js](https://threejs.org/), [PeerJS](https://peerjs.com/), [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) und die Schrift [Manrope](https://github.com/sharanda/manrope) sind mit Lizenzhinweisen in der HTML-Datei enthalten. Ohne WebGL zeigt Echo ein CSS-Balkendiagramm.

Echo steht unter der [MIT-Lizenz](LICENSE).
