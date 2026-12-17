# Optionaler Echo-Teamserver

Die öffentliche GitHub-Pages-Fassung führt Live-Sitzungen in Browsern durch. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) liefert statische Dateien aus. Der folgende separate Dienst bedient gemeinsame Pläne, dauerhaft geöffnete Fragebögen und Modellaufrufe auf dem eigenen System.

## Echo 5 auf dem eigenen Server

- [Veranstaltungen](EVENTS.md) unter `/events` bieten eine dauerhafte Fragerunde mit Räumen, Stimmrecht, Archiven und getrennter Leitung. Offene Direktsitzungen werden dort nicht übernommen.
- [Befragungen und Übungen](../SURVEYS.md) bieten persönliche Links, Fristen, Kontingente, begrenzte Quizversuche und freiwillige Zwischenstände.
- Unter **Gemeinsam bearbeiten** öffnet ihr den gespeicherten Plan. Folien und Kommentare werden regelmäßig aktualisiert. Gleichzeitige Änderungen derselben Folie brauchen eine Konfliktentscheidung. Bereits veröffentlichte Umfragen behalten ihre eigene Kopie.
- Optional liefert ein [MCP-Adapter](MCP.md) aggregierte Kennzahlen des angemeldeten Kontos.

## Lokal mit Node.js 24 ausprobieren

Im Repository-Stamm in einer POSIX-Shell ausführen. Die Zugangsschlüssel sind persönlich. Halte die Werte aus Git, Protokollen und den geteilten Links heraus.

```sh
export ECHO_USERS="$(node -p "JSON.stringify({leitung: require('node:crypto').randomBytes(32).toString('hex')})")"
export ECHO_DB="/tmp/echo-privat-$(node -p "require('node:crypto').randomUUID()").sqlite"
node server/server.mjs
```

Der Dienst lauscht standardmäßig auf [127.0.0.1:8787](http://127.0.0.1:8787/). Für die Anmeldung wird der Wert zum jeweiligen Benutzernamen aus der eigenen Schlüsselverwaltung benötigt. Der obige Testschlüssel ist in der startenden Shell in `ECHO_USERS` verfügbar. Für einen dauerhaften Betrieb hinterlege ein geschütztes JSON-Objekt mit Benutzername und jeweils eigenem zufälligen Schlüssel als Umgebungsvariable. Verwende mindestens 32 Zeichen je Wert. Gib als `ECHO_DB` einen dauerhaften, privaten Dateipfad außerhalb des Webverzeichnisses an. Die SQLite-Datei enthält Klartextdaten.

1. Öffne die vom Teamserver ausgelieferte Echo-Startseite und wähle **Räume & Team → Server prüfen & verbinden**. Melde dich mit dem eigenen Schlüssel an.
2. Erstelle einen Bereich. Die Person, die ihn erstellt hat, kann weitere konfigurierte Konten unter **Mitglieder** hinzufügen, entfernen und gespeicherte Einträge löschen. Mitglieder können Pläne lesen und als neue Fassung speichern. Sie können Umfragen veröffentlichen, schließen sowie gesammelte Antworten einschließlich Einzelangaben ansehen.
3. Speichere den aktuellen Plan. Wähle **Als Umfrage öffnen** und kopiere den Link. Für Quizfragen beachte die [unterstützten Übungen](../SURVEYS.md). Live-Bestenlisten und zeitgebundene Spiele bleiben im moderierten Modus. Der Server stellt eine Kopie ohne Lösungsschlüssel bereit. Teilnehmende können den Link benutzen, solange die Umfrage geöffnet und der Server erreichbar ist.
4. Über **Ergebnisse** lassen sich die Auswertung und die Einzelantworten abrufen. Eine wiederholte Einreichung mit derselben Tab-Kennung ersetzt den früheren Datensatz. Bei offenen Fragen, Ideen und Q&A lassen sich unterschiedliche Wortlaute als noch zu prüfende Fragen in die nächste Live-Runde übernehmen. Die Übernahme ist eine Momentaufnahme. Es gelten 500 Fragen je Live-Sitzung und 280 Zeichen je Frage.
5. **Schließen** sperrt weitere Einsendungen. **Löschen** entfernt beim Eigentümer die Umfrage mit den zugehörigen Datensätzen. Gesicherte Kopien, Datenbankreste und bereits heruntergeladene Berichte unterliegen der eigenen Löschregel.

## Betrieb und Zugang

- Nutze für externe Geräte einen HTTPS-Reverse-Proxy mit `ECHO_ORIGIN` gleich der öffentlichen Origin ohne abschließenden Schrägstrich. Der Server erwartet eine eigene Domain oder Subdomain mit der App unter `/`. Die Variable `PORT` ändert den lokalen Port. Der Dienst liefert nur die App und ausgewählte Integrationsdateien aus. Die Integrationspakete für die öffentliche Pages-Adresse sind separat erhältlich.
- **SSO** funktioniert über einen vorhandenen vertrauenswürdigen Proxy. Setze `ECHO_PROXY_KEY` auf einen getrennten, zufälligen Schlüssel mit mindestens 32 Zeichen. Der Proxy muss eingehende `X-Echo-Proxy`- und `X-Echo-User`-Header entfernen, den Nutzer authentifizieren und beide Header neu setzen. Der erste enthält das Proxy-Geheimnis, der zweite die verifizierte Kennung. Sichere den direkten Serverzugang gegen fremde Prozesse. Ohne diese Konfiguration werden solche Identitätsangaben ignoriert.
- Mit `ECHO_SSO_ONLY=1` erfordert auch der Abruf der Seite und der Serverfragebögen eine bestätigte Proxy-Identität. Die unabhängigen WebRTC-Live-Kanäle verwenden weiterhin Raumlink und optionalen Zugangscode. SSO prüft dort keine einzelnen Stimmen. Der Server registriert keinen eigenen Identitätsanbieter.
- Die Team-API erlaubt keinen anonymen Verwaltungszugriff. Freigegebene Umfragen sind standardmäßig für jeden mit dem Link erreichbar. Sie speichern sämtliche abgeschickten Antworten einschließlich Texten und Formularfeldern. Die Datenschutzschalter der Live-Abstimmung gelten separat. Definiere vor dem Einsatz die Zugriffsrechte, Aufbewahrung, Backups, Löschung sowie Proxy-Grenzen für Verkehr und Anfragen. Es gibt keine automatische Löschfrist.
- Die einfache lokale Begrenzung auf 1.200 API-Anfragen pro Minute und Gegenstelle sieht beim Betrieb hinter einem Proxy den Proxy selbst. Die maximale Anfragegröße beträgt 12 MiB, bei Einreichungen zusätzlich weniger als 512.000 Byte. Prüfe Last, Authentifizierung, Protokollierung und Wiederherstellung im Zielnetz.

## Optionale KI

Ein lokaler [Ollama-Dienst](https://docs.ollama.com/api/generate) mit installiertem Modell auf dem Server unter `http://127.0.0.1:11434` lässt sich mit `ECHO_MODEL` auf den Modellnamen einstellen. Ohne Modell funktionieren Ähnlichkeitsvorschläge, Wortfilter, Themen und einfache Stimmungsschätzungen im Browser. Bei KI-Nutzung gehen Thema oder ausgewählte freigegebene Texte an den Teamserver. Modellantworten sind Vorschläge. Der Editor prüft die Struktur und die Moderation die fachliche Richtigkeit. Nutzer mit Serverzugang können das Modell aufrufen. Beschränke die Berechtigung und Rechenlast passend zum Betrieb.

## Grenzen

Der Server ist eine einzelne Instanz mit SQLite und getrennten Planfassungen. Er übernimmt keine laufende WebRTC-Sitzung und stellt keine beendete Live-Runde wieder her. Automatische Verzeichnissynchronisierung, Hochverfügbarkeit und ein TURN-Dienst sind nicht enthalten. Die [Tests](../TESTS.md) prüfen den Dienst lokal inklusive Rollen und simulierten Proxy-Headern.

## Echo 5 und Antwortpfade

Verwende Client und Server gemeinsam in Version 5. Der HTTP-Header `X-Echo-Request` hat den Wert `5`. Der bestehende Endpunkt `/api/echo` akzeptiert auch `4` für ältere Anfragen. Der Server ergänzt die Tabellen beim Start. Sichere eine vorhandene Datenbank vor dem Versionswechsel und teste den Betrieb zuerst mit einer Kopie. Bestehende aktive Sitzungen vor dem Wechsel abschließen.

Die Seitenstatistik für schrittweise Formulare und Umfragen speichert die gehashte zufällige Tab-Kennung, Umfrage, Folie und Feld, Zeitpunkt sowie Aufruf und Weiterklick. Das gilt auch bei Abbruch. Eingabewerte werden erst bei einer Abgabe gesendet. Die Navigationsdaten verfallen beim Löschen der zugehörigen Umfrage. Das Schließen beendet die weitere Erfassung. Unter **Ergebnisse** zeigt der Server aggregierte Werte. Einzelantworten sind im Arbeitsbereich weiterhin für berechtigte Mitglieder abrufbar.

## Freiwillige Webhooks

Die Funktion ist standardmäßig aus. Richte die drei Umgebungsvariablen nur bei Bedarf direkt beim Serverbetreiber ein.

| Variable | Verwendung |
| --- | --- |
| `ECHO_WEBHOOK` | Feste HTTPS-Zieladresse. Keine Zugangsdaten im Benutzernamen oder Passwort der URL. Weiterleitungen sind gesperrt. |
| `ECHO_WEBHOOK_USER` | Genau ein für die Übergabe freigeschaltetes Konto. Für eine automatische Übergabe muss dieses Konto den Arbeitsbereich besitzen. |
| `ECHO_WEBHOOK_SECRET` | Eigener zufälliger Schlüssel mit mindestens 32 Zeichen, der nur dem Betreiber und der empfangenden Anwendung bekannt ist. |

- **Live-Bericht**. Melde dich vor Sitzungsbeginn an. Gehe zu **Auswertung → Bericht & Export → Webhook und Zustellprotokoll**. Die Auswahl der Berichtsteile steuert, welche Anzahlen nach einer Bestätigung versendet werden. Das Ereignis `live.report` enthält eine zufällige Sitzungskennung und die gewählten Kennzahlen `active`, `qa` und `counts`. Letztere sind die Anzahlen der Abgaben in Reihenfolge der geöffneten Fragen.
- **Dauerhafte Umfrage**. Aktiviere beim entsprechenden Eintrag **Webhook beim Schließen**. Dann löst auch das Schließen durch ein Mitglied die Übergabe aus. `survey.closed` enthält die Umfragenummer und die Zahl der abgegebenen Fragebögen. Der Schalter bleibt bei Wiederöffnung erhalten. Über **Abschluss übermitteln** kannst du eine fehlgeschlagene Übergabe erneut anstoßen. Es gibt keinen Hintergrunddienst für automatische Wiederholungen.
- **Prüfung beim Empfänger**. Das Ziel erhält einen JSON-POST. Prüfe `X-Echo-Signature` als hexadezimale HMAC-SHA-256 über die unveränderten Body-Bytes. Verarbeite jeden `Idempotency-Key` höchstens einmal. Bestätige erst nach erfolgreicher Verarbeitung mit HTTP 2xx. Nach sechs Sekunden bricht Echo den Zustellversuch ab. Eine Zustellung trotz Zeitüberschreitung ist möglich.
- **Protokoll**. Echo speichert für identische Angaben an dasselbe Ziel einen Schlüssel, Ereignistyp, Zeitpunkt, Status und Zahl der Versuche. Eine erfolgreiche Sendung wird für denselben Inhalt unterdrückt. Eine Wiederöffnung mit identischer Abgabezahl erzeugt daher keine zweite Meldung. Die letzten zehn Einträge sind für das freigeschaltete Konto sichtbar. Das separate Zustellprotokoll bleibt beim Löschen einer Umfrage erhalten. Plane seine Aufbewahrung im eigenen Betrieb ein.

Die Tests verwenden einen simulierten Empfänger. Die Live-App auf GitHub Pages sendet ohne die separate Einrichtung keine Webhooks.
