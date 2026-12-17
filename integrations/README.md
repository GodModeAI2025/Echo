# Präsentationen, Konferenzen und Tabellen

[Übersicht öffnen](https://godmodeai2025.github.io/Echo/integrations/) · [Zurück zur Anleitung](../README.md)

Starte die Sitzung im normalen Browser und lasse diesen Tab offen. Unter **Live → Teilen** stehen die öffentliche URL, der QR-Code als PNG und ein Einbettungscode. Der Link zur Mitmoderation enthält ein Geheimnis. Er gehört ausschließlich in die Hände der Mitmoderation.

Die folgenden Bausteine sind Quellcode und Installationspakete. Für eine Installation im jeweiligen Unternehmen gelten dessen Freigaben. Es gibt keine automatische Veröffentlichung in den App-Stores der Anbieter. Die Einbindungen nutzen nur den angegebenen Ausschnitt der jeweiligen Plattformfunktionen.

## PowerPoint

Lade [powerpoint.xml](powerpoint.xml) für einen [Office-Aufgabenbereich](https://learn.microsoft.com/en-us/office/dev/add-ins/quickstarts/powerpoint-quickstart-vs) und stelle ihn über den für deine Installation vorgesehenen Add-in-Katalog bereit. Das Manifest verweist auf die veröffentlichte Pages-App. Wähle eine Folie und dort über **Echo 5** die QR- oder Ergebnis-PNG aus. **In Folie einfügen** ruft die Bildfunktion von Office.js auf. Das Add-in braucht Schreibzugriff auf die Präsentation. Zum Steuern wähle im privaten Leitungsfenster **Live → Fernbedienung → Steuerlink kopieren**. Kopple im Aufgabenbereich den geheimen Link derselben Echo-Installation. Du kannst im Bearbeitungsmodus eine einzeln ausgewählte Folie mit der nächsten Echo-Frage verknüpfen und **Folienauswahl beobachten** aktivieren. Wenn du erneut zu dieser Folie wechselst, fordert der Aufgabenbereich die nächste Runde an. Rücksprünge und übersprungene Runden lösen keine Abstimmung aus. Die Zuordnung gilt für die aktuelle Kopplung. Sie setzt eine lesbare Folien-ID voraus und bietet keine Zusage für die Bildschirmpräsentation. Verwende bei Bedarf die manuelle Fernbedienung.

## Google Slides

Erstelle in der Zielpräsentation ein [gebundenes Apps-Script-Projekt](https://developers.google.com/apps-script/guides/slides/) mit [Code.gs](Code.gs) und einer HTML-Datei namens [Echo](Echo.html). Lade die Präsentation neu und autorisiere die Aktion für dieses Dokument. **Echo 5 → Echo einfügen** fügt das gewählte PNG auf der aktiven Folie ein. Optional öffnet ein Klick darauf den angegebenen Teilnahme- oder Umfragelink. Für einen anderen Host passe die Linkprüfung im Skript an. Die Seitenleiste kann einen geheimen Echo-Steuerlink öffnen. Behalte die Seitenleiste privat. Google Slides wird manuell gesteuert.

## Microsoft Teams

Das [Teams-Paket](Echo-Teams.zip) enthält [Manifest](manifest.json), farbiges Logo und Kontursymbol. Installiere es in einer Testumgebung, die eigene Apps erlaubt. Der [persönliche Tab](https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/how-to/create-personal-tab) nimmt die öffentliche Echo-Adresse entgegen und öffnet die Teilnehmeransicht. Die Konferenzleitung teilt das separate Bühnenfenster. Der Tab steuert keine PowerPoint-Präsentation.

## Webex und Zoom

| Plattform | Startadresse für die Registrierung | Funktion |
| --- | --- | --- |
| [Webex Embedded Apps](https://developer.webex.com/create/docs/embedded-apps-guide) | [Webex-Einstieg](https://godmodeai2025.github.io/Echo/integrations/bridge.html?app=webex) | Initialisiert das eingebettete SDK. Nach Eingabe des öffentlichen Links bereitet **Im Meeting teilen** die Freigabe mit `setShareUrl` vor. |
| [Zoom Apps SDK](https://appssdk.zoom.us/classes/ZoomSdk.ZoomSdk.html) | [Zoom-Einstieg](https://godmodeai2025.github.io/Echo/integrations/bridge.html?app=zoom) | Initialisiert `openUrl` und `shareApp`. Der Nutzer kann die App-Ansicht im Meeting teilen oder Echo im Browser öffnen. |

Die Plattformen verlangen eigene Registrierung und erlaubte Domains. SDK-Freigaben, Sicherheitsheader und gegebenenfalls OAuth-Rücksprungadressen müssen in der jeweiligen Umgebung eingerichtet werden. Für eigene Domains passe die Startadressen und Manifest-URLs an. Der [gemeinsame Einstieg](bridge.html) prüft den öffentlichen Link auf dieselbe Origin und dasselbe Echo-Verzeichnis. Für Live-Abstimmungen muss der eingebettete Browser PeerJS und WebRTC zulassen. Ein regulärer Browser und die Fensterfreigabe bleiben ein Ausweichweg.

## Google Sheets

Richte für die verwendete HTTPS-Origin eine Google-Web-Client-ID mit aktivierter [Sheets API](https://developers.google.com/workspace/sheets/api/quickstart/js) ein. **Auswertung → Bericht & Export → Google Sheets** öffnet eine eigene Seite. Der ausgewählte Bericht gelangt über eine auf Fenster und Origin geprüfte Nachricht dorthin. Google Identity Services wird erst nach Klick geladen. Bestätige anschließend den Export mit dem gewünschten Google-Konto. Die Seite beantragt `drive.file` und erstellt eine neue Tabelle. Alle Zellinhalte sind Text. Es werden weder Tokens im Browser gespeichert noch bestehende Dateien überschrieben.

## Video und eigene Seiten

Der Videolink unter **Teilen** kombiniert eine Live-Sitzung mit einem HTTPS-Video. YouTube und Vimeo werden als eingebettete Player geladen, andere URLs benötigen ein vom Browser abspielbares Format. Erst **Video laden** kontaktiert den Videoanbieter. Der Kopiercode für den iframe lässt sich neben einem eigenen Livestream einbauen. Zugangsregeln, Cookies und die erlaubten Einbettungsquellen des Webhosts gelten weiterhin.
