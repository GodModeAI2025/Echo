const { chromium } = require('playwright');
const path = require('node:path');
module.exports = async function localLive(run) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-background-networking', '--disable-webgl', '--mute-audio']
  });
  try {
    const c = await browser.newContext({
      acceptDownloads: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block'
    });
    c.setDefaultTimeout(11000);
    // Intercept the application and all signaling. No external PeerJS or STUN requests.
    const base = 'https://echo.test/Echo/',
      errors = [],
      sockets = new Map();
    c.on('page', (p) => {
      p.on('console', (m) => {
        if (m.type() === 'error') console.log('browser', m.type(), m.text().slice(0, 200));
      });
      p.on('pageerror', (e) => {
        errors.push(e.message);
        console.log('Page error', e.message);
      });
      p.on('dialog', (d) => d.accept());
    });
    await c.route('**/*', (r) =>
      r.request().url() === base
        ? r.fulfill({
            path: path.join(__dirname, '..', 'index.html'),
            contentType: 'text/html; charset=utf-8'
          })
        : r.abort()
    );
    await c.routeWebSocket('**/*', (ws) => {
      const id = new URL(ws.url()).searchParams.get('id');
      sockets.set(id, ws);
      ws.onMessage((data) => {
        const m = JSON.parse(data);
        if (m.dst && sockets.has(m.dst)) sockets.get(m.dst).send(JSON.stringify({ ...m, src: id }));
      });
      ws.onClose(() => sockets.delete(id));
      setTimeout(() => ws.send(JSON.stringify({ type: 'OPEN' })), 35);
    });
    await c.addInitScript(() => {
      const PC = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends PC {
        constructor(cfg, ...args) {
          super({ ...cfg, iceServers: [] }, ...args);
        }
      };
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (url) => (window.copied = url) }
      });
    });

    await run({ c, base, errors });
  } finally {
    await browser.close();
  }
};
