const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
(async () => {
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
      sockets = new Map(),
      types = new Set();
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
        types.add(m.type);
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
    const h = await c.newPage();
    await h.goto(base);
    await h.waitForSelector('#go');
    await h.setViewportSize({ width: 1400, height: 940 });
    const noOp = async (page) => {
      const missing = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter(
            (el) =>
              el.getClientRects().length &&
              !el.disabled &&
              !el.onclick &&
              !(el.type === 'submit' && el.form && (el.form.method === 'dialog' || el.form.onsubmit))
          )
          .map((x) => x.id || x.textContent.trim())
      );
      assert.deepEqual(missing, [], 'Visible buttons without action: ' + missing.join(', '));
    };
    const screen = async (name) => {
      if (process.env.ECHO_SCREENS)
        await h.screenshot({ path: path.join(process.env.ECHO_SCREENS, name + '.png') });
    };
    await noOp(h);
    await screen('overview5');
    for (const [id, panel] of [
      ['qaSetup', 'qaConfig'],
      ['themeSetup', 'themeDialog'],
      ['roomsSetup', 'workspace'],
      ['extras', 'tools3'],
      ['preflight5', 'context5'],
      ['add', 'builder'],
      ['allFormats', 'library'],
      ['templates', 'templateDialog'],
      ['help', 'info']
    ]) {
      await h.click('#' + id);
      await h.waitForSelector('#' + panel);
      await noOp(h);
      if (id === 'allFormats') await screen('gallery5');
      if (id === 'preflight5') {
        await h.getByRole('button', { name: 'Verbindung prüfen' }).click();
        await h.getByRole('button', { name: 'Testlink kopieren' }).click();
        const check = await c.newPage();
        await check.goto(await h.evaluate(() => window.copied));
        await check.getByRole('button', { name: 'Verbindung prüfen' }).click();
        for (const page of [h, check])
          await page.locator('#checkStatus5').filter({ hasText: 'Erfolgreich' }).waitFor();
        await check.close();
        assert(await h.evaluate(() => !started && !posts.size));
      }
      await h.keyboard.press('Escape');
      await h.waitForSelector('#' + panel, { state: 'hidden' });
    }
    await h.click('#only');
    await h.click('#go');
    await h.waitForFunction(() => peer?.open);
    const g = await c.newPage();
    await g.goto(await h.evaluate(() => urlWith('join=' + room)));
    await g.waitForFunction(() => online);
    await noOp(g);
    await noOp(h);
    await g.fill('#postText', 'Wie läuft die Einführung in den Standorten ab?');
    await g.click('#post');
    await h.waitForFunction(() => posts.size === 1);
    await screen('pending5');
    await h.click('#reviewNow5');
    await noOp(h);
    await screen('freigabe5');
    await h.click('#checkList5 .primary');
    await h.click('#check5 .row .dismiss');
    await g.waitForFunction(() => guestFeed.size === 1);
    await noOp(g);
    await h.click('#qaTab');
    await noOp(h);
    await h.click('#qaTools5');
    await noOp(h);
    await h.keyboard.press('Escape');
    await h.click('#reports');
    await noOp(h);
    await h.click('#exportMore');
    await noOp(h);
    assert(await h.isHidden('#dispatch'));
    await h.keyboard.press('Escape');
    await h.click('#present');
    await h.click('#finish');
    await noOp(h);
    assert.equal(await h.isVisible('#reviewBar5'), false);
    assert.deepEqual(errors, []);
    console.log('PASS menu navigation, only Q&A, review, participant and export controls');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
