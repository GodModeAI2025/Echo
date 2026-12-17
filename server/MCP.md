# Echo 5 · Veranstaltungskennzahlen über MCP

Der optionale Adapter läuft als eigener lokaler Prozess mit Node.js 24. Er bietet ein einziges Werkzeug `echo_event_metrics` ohne Argumente. Der [Teamserver](README.md) mit [Veranstaltungen](EVENTS.md) muss separat laufen. GitHub Pages allein genügt dafür nicht.

## Einrichten

1. Richte auf dem Teamserver ein eigenes Konto ein. Beschränke dessen Veranstaltungsrollen zeitlich und auf die benötigten Veranstaltungen.
2. Konfiguriere im MCP-Client den Transport **stdio**, den Befehl **node** und als einziges Argument den absoluten Pfad zu `server/metrics-mcp.mjs`.
3. Übergib diesem Prozess zwei Umgebungsvariablen. Setze `ECHO_MCP_URL` auf die vertrauenswürdige HTTPS-Origin, etwa `https://echo.example.org`. Lokal geht auch `http://127.0.0.1:8787`. Hinterlege für `ECHO_MCP_BEARER` über die Geheimnisverwaltung des Clients den einzelnen Schlüssel aus `ECHO_USERS` ohne das Präfix „Bearer“ (mindestens 32 sichtbare ASCII-Zeichen ohne Leerzeichen).
4. Starte den Adapter über den Client. Prüfe das angebotene Werkzeug und rufe es mit `{}` auf. Eine mögliche Frage lautet „Wie viele Publikumsfragen sind insgesamt noch offen?“

**Zugriff** Der Adapter sendet ausschließlich `POST /api/events` mit `{"op":"metrics"}` und folgt keinen Weiterleitungen. Er bietet keine Schreiboperationen. Der Teamschlüssel selbst kann außerhalb des Adapters weitergehende Rechte haben. Verwende nur vertrauenswürdige Clients und hinterlege den Schlüssel weder im Repository noch im Chat. Reiner SSO-Betrieb ohne akzeptierte Bearer-Anmeldung wird nicht unterstützt.

## Ergebnis und Grenzen

`totals` summiert die Werte aller aktuell zugänglichen Veranstaltungen. `events` enthält dieselben Werte pro Veranstaltung, über alle Räume hinweg. `total` zählt öffentliche Hauptfragen. Es gilt `total = open + answered + done`. `votes` summiert Unterstützungen über Fragen hinweg. Eine Person kann mehrere Fragen unterstützen.

Eine stabile `ref` (erste 16 Hexzeichen des SHA-256-Hashes der Veranstaltungs-ID) ermöglicht Vergleiche. Der Adapter entfernt Titel, Original-IDs und alle weiteren Texte des Servers vor der Weitergabe. Auch kleine Fallzahlen können Rückschlüsse ermöglichen. Prüfe vorab, wo dein Client die Daten verarbeitet und speichert. Laufende WebRTC-Sitzungen und Umfrage-Einzelantworten sind außerhalb dieser Auswertung.

Pro Prozess gelten 30 Abrufe pro Minute, zwei gleichzeitige Abrufe und zehn Sekunden Zeitlimit pro Abruf. Bei Fehlern zuerst URL, Konto und Gültigkeit der Rollen prüfen.

Der Adapter nutzt [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) mit [stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio), [Werkzeugaufrufen](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) und alternativ dem [Initialisierungsablauf von 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle). Lokale Tests mit simulierten API-Antworten starten über `node --test tests/metrics-mcp.test.mjs`.
