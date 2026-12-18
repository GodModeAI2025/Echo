# Lizenzen und verwendete GitHub-Projekte

[Echo 5](https://github.com/GodModeAI2025/Echo) · © 2026 Mark Zimmermann

Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE). Der nicht kommerzielle Betrieb der öffentlichen Website ändert die Lizenz des Codes nicht. Für die verwendeten Komponenten gelten die jeweiligen Originalbedingungen.

## In Echo enthaltene Komponenten

| GitHub-Projekt | Verwendung | Urheberangabe | Lizenz |
| --- | --- | --- | --- |
| [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) | 3D-Diagramme mit WebGL | © 2010–2023 three.js authors | MIT |
| [PeerJS 1.5.5](https://github.com/peers/peerjs) | Aufbau der WebRTC-Datenkanäle | © 2015 Michelle Bu und Eric Zhang | MIT |
| [QR Code Generator 1.4.4](https://github.com/kazuhikoarase/qrcode-generator) | Teilnahme per QR-Code | © 2009 Kazuhiko Arase | MIT |
| [Manrope](https://github.com/googlefonts/manrope) | In der HTML-Datei eingebettete WOFF2-Schrift | © 2019 The Manrope Project Authors | SIL Open Font License 1.1 |
| [PDF.js](https://github.com/mozilla/pdf.js) · pdfjs-dist 6.5.438 | PDF-Seiten und Text lokal einlesen | © 2024 Mozilla Foundation | [Apache License 2.0](vendor/pdfjs-LICENSE.txt) |
| [fflate 0.8.2](https://github.com/101arrowz/fflate) | PPTX-Dateien lokal entpacken | © 2023 Arjun Barrett | [MIT](vendor/fflate-LICENSE.txt) |

Die vollständigen Hinweise zu Echo und den ersten vier Komponenten stehen in [index.html](index.html) und sind unter [Lizenzen](https://godmodeai2025.github.io/Echo/#lizenzen) aufklappbar. Der Originalvermerk von Manrope enthält noch die frühere Projektadresse. Die Tabelle verweist auf das aktuelle Repository. Die Schrift ist lokal eingebettet und benötigt keinen Abruf von Google Fonts. Die [Importmodule](vendor/README.md) mit ihren Lizenztexten liegen im Ordner `vendor/`.

## Optionale Anbindungen und Testwerkzeuge

Die [Integrationen](integrations/) können Office.js, die Microsoft Teams JavaScript-Bibliothek, das Webex Embedded Apps SDK, das Zoom Apps SDK oder Google Identity Services direkt vom Anbieter laden. Für diese Dienste und Bibliotheken gelten die jeweiligen Anbieterbedingungen. Hinweise zu Verbindungen und übermittelten Daten stehen in der [Datenschutzerklärung](https://godmodeai2025.github.io/Echo/#datenschutz).

Die [Tests](TESTS.md) nutzen unter anderem [Playwright](https://github.com/microsoft/playwright), [Playwright für Python](https://github.com/microsoft/playwright-python), [Pillow](https://github.com/python-pillow/Pillow) und [ZXing-C++](https://github.com/zxing-cpp/zxing-cpp). Diese Werkzeuge werden separat installiert und gehören nicht zur ausgelieferten Webanwendung.
