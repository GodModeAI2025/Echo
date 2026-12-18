# Veranstaltungen in Echo 5

Die dauerhafte Fragerunde nutzt den [Echo-Teamserver](README.md) mit SQLite. Sie hat einen eigenen Sitzungszustand. Die schnelle WebRTC-Runde auf GitHub Pages bleibt getrennt. Es gibt keinen automatischen Import einer laufenden Browser-Sitzung.

## Start

1. Starte den Teamserver mit persönlichen Schlüsseln oder richte den vorhandenen SSO-Proxy ein. Für einen Probelauf am selben Gerät öffne [Veranstaltungen](http://127.0.0.1:8787/events). Für andere Geräte verwende die öffentliche HTTPS-Adresse des eigenen Teamservers mit dem Pfad `/events`. Hinter einem Proxy muss `ECHO_ORIGIN` mit der externen Adresse übereinstimmen. Bei `ECHO_SSO_ONLY=1` müssen sich auch die Gäste am Proxy anmelden.
2. Melde dich mit deinem persönlichen Schlüssel an oder lasse das Feld bei SSO leer. Lege eine Veranstaltung an. Die Zugangsart gilt für alle Räume und lässt sich später nicht umstellen.
3. **Offen** gibt einen gemeinsamen Link samt QR-Code aus. Echo zählt eine Unterstützung pro Browserkennung und Frage. Bei freigegebenem Browserspeicher bleibt diese Kennung für den erneuten Besuch auf diesem Gerät im jeweiligen Browser erhalten. Das Löschen des Speichers, der Gerätewechsel oder andere Profile ermöglichen weitere Kennungen. Ohne verfügbaren Speicher ist nach dem Neuladen ein neues Postfach aktiv.
4. **Geschlossen** erzeugt einzelne Einladungslinks. Sichere sie unmittelbar nach dem Erstellen. Der Server speichert nur den Hash der Zugangskennung. Ein zweites Gerät am selben Link hat dasselbe Stimmrecht und denselben privaten Posteingang. Widerrufen sperrt die Einladung für weitere Abrufe. Frühere Stimmen bleiben gezählt. Weder Einladungen noch Browserkennungen belegen die Identität einer Person.
5. Leite ausschließlich den Teilnahmelink weiter. Bei geschlossenen Veranstaltungen erhält jede Person einen eigenen Link. Ein Link mit `#manage=` erfordert ein berechtigtes Konto. Das Bühnenfenster öffnet die Verwaltung separat. Teile nur dieses Fenster.

## Von der Einladung bis zum Archiv

- **Vor dem Termin** öffnet die Sammlung mit manueller Freigabe. Unter **Ablauf & Räume** kannst du neue Fragen, Stimmabgabe und sofortige Veröffentlichung einzeln steuern. Die Einstellungen gelten für die gesamte Veranstaltung.
- **Zeitfenster für Fragen und Abstimmung** lässt für beide Aktionen getrennte Öffnungs- und Schließzeiten zu. Die Eingabe erfolgt in der angezeigten lokalen Zeitzone. Der Server prüft jede Änderung ab dem Beginn und bis ausschließlich zum Ende. Ein leeres Feld lässt diese Grenze offen. Die Schalter für Einreichungen und Abstimmungen sowie der Archivmodus haben Vorrang.
- **Live** behält dieselben Links, Beiträge und Stimmen. Räume haben eigene Fragen und Filter. Wer teilnehmen darf, kann zwischen sämtlichen Räumen der Veranstaltung wechseln. Für voneinander vertraulich getrennte Gruppen verwende separate Veranstaltungen.
- **Antwortarchiv** verhindert neue Beiträge, Stimmänderungen und Antworten auf Nachfragen. Die Redaktion kann weiter öffentliche Antworten pflegen. Die Öffentlichkeit sieht die freigegebenen Fragen, Themen, Antworten und ihren Bearbeitungsstand.
- **Antwort & Status** trennt den öffentlichen Text von der internen Zuständigkeit, Frist und Notiz. Der Filter für überschrittene Termine verwendet das Tagesende in UTC. Die Statuswerte reichen von offen und in Klärung bis beantwortet und umgesetzt.
- **Privat antworten** schreibt ins Postfach der ursprünglichen Frage, auch nach einer Zusammenführung. Für jeden Ursprung lässt sich genau eine private Antwort speichern, ändern oder durch Leeren entfernen. Sie ist für alle berechtigten Teamrollen und die einreichende Browserkennung bzw. Einladung sichtbar. Auf geteilten Geräten oder bei weitergereichten Einladungen können andere mitlesen.
- **Bericht** zählt erledigte Fragen unter den zehn am stärksten unterstützten öffentlichen Fragen des aktuellen Raums. Der JSON-Export enthält öffentliche Antworten und Nachfragen mit Ergebnissen. Der Textbericht ist eine Kurzfassung. Die Übersicht summiert öffentliche Kennzahlen je Veranstaltung über alle Räume.

## Moderation

**Vergleichen** zeigt die gewählte Hauptfrage, eine zweite Frage und die Zahl verschiedener Stimmkennungen. Hinweise zu Verneinungen, Zahlen, Richtungswechseln und abweichenden Begriffen basieren auf dem gleichen lokalen Wortvergleich wie im Browsermodus. Sie können irren. Prüfe deshalb immer beide Texte.

- **Verwandtes Thema** und **Gegenposition** verbinden Fragen bei getrennten Stimmen. Für Gäste sind die Verbindungen nur zu anderen freigegebenen Fragen sichtbar. Die Moderation kann eine Verknüpfung auch nach dem Zurückhalten einer Frage über **Verbindung lösen** entfernen.
- **Gleiche Frage** bündelt erst nach Prüfung des gemeinsamen Zählers. Bei zwölf und neun Stimmen mit fünf Überschneidungen sind es 16. Der öffentliche Text, Status und die Antwort der Hauptfrage bleiben maßgeblich. Eine ungeprüfte Hauptfrage bleibt ungeprüft. Beende offene Nachfragen und löse Verknüpfungen vor dem Zusammenführen.
- **Trennen** löst die jüngste Zusammenführung. Die alten Stimmen gehören weiterhin zu ihren ursprünglichen Fragen. Während der Gruppierung neu erteilte Stimmen gehören der Hauptfrage. Rücknahmen entfernen die Unterstützung aus sämtlichen beteiligten Originalen. Mehrfach gebündelte Gruppen lassen sich schrittweise trennen.
- **Seite auswählen** oder einzelne Markierungen ermöglichen gemeinsame Freigabe, Rückstellung, Ablehnung, Thematisierung oder Erledigung. Die Auswahl gilt für die sichtbare Seite. Kontrolliere die Liste vor Bestätigung.
- **Hervorheben** zeigt eine Frage in einem separaten Fokusbereich. Die Rangliste des Publikums bleibt nach Stimmen sortiert. Bei Gleichstand steht die ältere Frage vorne.
- **Nachfrage starten** öffnet eine zusätzliche Abstimmung mit zwei bis zehn Optionen je freigegebener Hauptfrage. Sie ist unabhängig von der Länge eines Präsentationsplans. Eine neue Wahl ersetzt die bisherige. Wird die Hauptfrage zurückgehalten, verschwindet auch die Nachfrage beim Publikum. Solange die Hauptfrage nicht freigegeben oder die Abstimmung gesperrt ist, zeigt Echo die offene Nachfrage im Team als pausiert an. Die Leitung kann sie über **Nachfrage beenden** endgültig schließen, während die Hauptfrage zurückgehalten bleibt.

## Rollen und Übergabe

Alle Teamrollen sehen auch interne Notizen, unveröffentlichte Beiträge und private Antworten. Erteile diese Rechte nur befugten Personen. Unter **Team & Aufbewahrung** vergibt die Verwaltung Zugriffe auf bestehende Teamkonten für bis zu 365 Tage und kann sie widerrufen.

| Rolle | Rechte |
| --- | --- |
| Antwortredaktion | Fragen lesen, antworten, Aufgaben und Status pflegen, öffentliche Berichte abrufen |
| Moderation | Zusätzlich freigeben, zurückhalten, gruppieren, verbinden und gemeinsam bearbeiten |
| Vertretung | Zusätzlich die Leitung übernehmen |
| Verwaltung | Zusätzlich Zugänge, Einladungen, Löschfrist und endgültiges Löschen verwalten |

Nur das aktuell leitende Konto steuert die Phase, legt Räume an, setzt den Fokus und öffnet oder schließt Nachfragen. Die Verwaltung kann bei eigener Leitung an eine Vertretung übergeben. Bei Ausfall kann sich eine berechtigte Vertretung separat anmelden und die Leitung übernehmen. Mit **Leitung zurückgeben** übergibt die Vertretung wieder an die Verwaltung. Endet ihre Berechtigung, fällt die Leitung bei der nächsten serverseitigen Prüfung an die Verwaltung zurück. Eine veraltete Änderung wird vom Server zurückgewiesen. Für mehrere Personen sind getrennte Konten nötig. Mehrere Tabs desselben Kontos gelten als dieselbe Leitung.

## Daten und Betriebsgrenzen

Der Server bestätigt Änderungen erst nach dem SQLite-Commit. Stimmen und Fragen bleiben beim Neuladen und beim Neustart mit derselben Datenbank erhalten. Wiederholungen einer unbestätigten Gastanfrage über **Erneut versuchen** benutzen dieselbe Vorgangskennung. Die Oberfläche holt Änderungen etwa alle drei Sekunden. Ein geöffneter Editor behält den ursprünglichen Stand. Ändert sich die eigene Rolle oder die Leitung, schließt er beim nächsten erfolgreichen Abgleich und verwirft den Entwurf. Nach einem Widerruf entfernt die Oberfläche die gesperrte Ansicht beim nächsten abgewiesenen Abruf. Bereits erhaltene Daten lassen sich nicht zurückholen. Das Bühnenfenster erhält über das Verwaltungsfenster ausschließlich die öffentliche Ansicht und muss nach dessen Schließen erneut geöffnet werden.

Pro Veranstaltung sind bis zu 30 Räume möglich, pro Raum bis zu 2.000 Fragen und pro Kennung bis zu 30 Fragen. Das sind Anwendungsgrenzen. Die lokale API begrenzt Veranstaltungszugriffe auf 6.000 Anfragen pro Minute und Gegenstelle. Hinter einem Proxy teilen sich Verbindungen gegebenenfalls dasselbe Limit. Es gibt keine zugesicherte Reichweite oder Verfügbarkeit. Bei stark ausgelasteten Netzwerken vor Ort mit den vorgesehenen Geräten prüfen.

Die Daten bleiben bis zum manuellen Löschen oder zur gewählten Frist in der Serverdatenbank. Nach Ablauf ist ein Abruf gesperrt. Der Löschlauf erfolgt beim Start und anschließend etwa einmal pro Minute. Kopien in Sicherungen, Downloads, lokale Browserkennungen und bereits gesehene Inhalte bleiben davon unberührt. Für öffentliche Installation Zugriffsschutz, Sicherungen und Löschverfahren selbst planen.

## Lokale Prüfung

- `node --test tests/events5.test.mjs` prüft die HTTP-API mit temporären Datenbanken, Neustart, Rollen, Stimmen, Sichtbarkeit und synthetischen Beiträgen.
- `ECHO_TEST_NO_PORT=1 node --test tests/events5.test.mjs` prüft dieselben Fachabläufe direkt in SQLite ohne HTTP-Transport. Origin- und Header-Prüfungen sind dabei ausgenommen.
- `node tests/events5.browser.cjs` prüft die Menüs mit isolierten Chromium-Fenstern, temporärem Server und Testkonten. Der Test simuliert auch einen Bestätigungsverlust nach erfolgreicher Speicherung und prüft auf horizontalen Überlauf zwischen 320 und 1.100 Pixeln. Verwende dieselbe Playwright-Umgebung wie im [Prüfprotokoll](../TESTS.md).

Die 250 eingereichten Fragen und 100 simulierten Stimmkennungen sind ein Funktionstest. Ein Test mit echten Mobilgeräten, WLAN-Wechsel oder einem externen SSO-Anbieter steht separat an.
