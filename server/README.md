# Optionaler Echo-Teamserver

Die öffentliche GitHub-Pages-Fassung führt Live-Sitzungen in Browsern durch. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) liefert statische Dateien aus. Der folgende separate Dienst bedient gemeinsame Pläne, dauerhaft geöffnete Fragebögen und Modellaufrufe auf dem eigenen System.

## Lokal mit Node.js 24 ausprobieren

Im Repository-Stamm in einer POSIX-Shell ausführen. Die Zugangsschlüssel sind persönlich. Halte die Werte aus Git, Protokollen und den geteilten Links heraus.

```sh
export ECHO_USERS="$(node -p "JSON.stringify({leitung: require('node:crypto').randomBytes(32).toString('hex')})")"
export ECHO_DB="/tmp/echo-privat-$(node -p "require('node:crypto').randomUUID()").sqlite"
node server/server.mjs
```

Der Dienst lauscht standardmäßig auf [127.0.0.1:8787](http://127.0.0.1:8787/). Für die Anmeldung wird der Wert zum jeweiligen Benutzernamen aus der eigenen Schlüsselverwaltung benötigt. Der obige Testschlüssel ist in der startenden Shell in `ECHO_USERS` verfügbar. Für einen dauerhaften Betrieb hinterlege ein geschütztes JSON-Objekt mit Benutzername und jeweils eigenem zufälligen Schlüssel als Umgebungsvariable. Verwende mindestens 32 Zeichen je Wert. Gib als `ECHO_DB` einen dauerhaften, privaten Dateipfad außerhalb des Webverzeichnisses an. Die SQLite-Datei enthält Klartextdaten.

1. Öffne die vom Teamserver ausgelieferte Echo-Startseite und wähle **Räume & Team → Server prüfen**. Melde dich mit dem eigenen Schlüssel an.
2. Erstelle einen Bereich. Die Person, die ihn erstellt hat, kann weitere konfigurierte Konten unter **Mitglieder** hinzufügen, entfernen und gespeicherte Einträge löschen. Mitglieder können Pläne lesen und als neue Fassung speichern. Sie können Umfragen veröffentlichen, schließen sowie gesammelte Antworten einschließlich Einzelangaben ansehen.
3. Speichere den aktuellen Plan. Wähle **Als Umfrage öffnen** und kopiere den Link. Verwende einen Plan ohne Quiz und Bestenliste. Der Server stellt eine Kopie ohne Lösungsschlüssel bereit. Teilnehmende können den Link benutzen, solange die Umfrage geöffnet und der Server erreichbar ist.
4. Über **Ergebnisse** lassen sich die Auswertung und die Einzelantworten abrufen. Eine wiederholte Einreichung mit derselben Tab-Kennung ersetzt den früheren Datensatz. Bei offenen Fragen, Ideen und Q&A lassen sich unterschiedliche Wortlaute als noch zu prüfende Fragen in die nächste Live-Runde übernehmen. Die Übernahme ist eine Momentaufnahme. Es gelten 200 Fragen je Live-Sitzung und 280 Zeichen je Frage.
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

Der Server ist eine einzelne Instanz mit SQLite und getrennten Planfassungen. Er übernimmt keine laufende WebRTC-Sitzung und stellt keine beendete Live-Runde wieder her. Gleichzeitiges Bearbeiten derselben Planfassung, automatische Verzeichnissynchronisierung, Hochverfügbarkeit und ein TURN-Dienst sind nicht enthalten. Die [Tests](../TESTS.md) prüfen den Dienst lokal inklusive Rollen und simulierten Proxy-Headern.
