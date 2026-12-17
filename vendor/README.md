# Lokale Lesemodule

Echo lädt diese Dateien über relative URLs beim Dokumentimport. Für den normalen Livebetrieb reicht die index.html. Für den Import muss der statische Webserver die Dateien unter vendor/ als JavaScript-Module bereitstellen.

| Paket | Mitgelieferte Dateien | Lizenz |
| --- | --- | --- |
| [pdfjs-dist 6.5.438](https://www.npmjs.com/package/pdfjs-dist/v/6.5.438) | build/pdf.min.mjs, build/pdf.worker.min.mjs und build/pdf.renderer.min.mjs | [Apache 2.0](pdfjs-LICENSE.txt) |
| [fflate 0.8.2](https://www.npmjs.com/package/fflate/v/0.8.2) | esm/browser.js als fflate.mjs | [MIT](fflate-LICENSE.txt) |

Echo verwendet PDF.js für gerenderte Seiten und Textextraktion. Die PPTX-Verarbeitung öffnet mit fflate ausgewählte Einträge und liest Folien und Beziehungen mit dem XML-Parser des Browsers. Beide Pakete liegen lokal bei. Für diese Importe ist keine Anmeldung erforderlich.
