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
    for (const w of [320, 375, 800, 1280]) {
      await h.setViewportSize({ width: w, height: 820 });
      await h.click('#preflight5');
      assert(await h.isVisible('#context5'));
      assert(await h.evaluate(() => $('context5').scrollWidth <= $('context5').clientWidth));
      await h.click('#context5 .dismiss');
    }
    await h.click('#extras');
    assert(!(await h.isVisible('#model5')));
    await h.click('#pulsePlan5');
    await h.click('#preflight5');
    await h.locator('#contextBody5 textarea').first().fill('Internes Stichwort');
    await h.click('#context5 .dismiss');
    await h.click('#go');
    await h.waitForFunction(() => peer?.open);
    const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
    await stage.waitForFunction(() => !!lastScreen);
    await h.click('#remoteOpen5');
    const remote = await c.newPage();
    await remote.goto(await h.inputValue('#remoteLink5'));
    await remote.waitForSelector('#remote5 button');
    assert.match(await remote.textContent('#remote5'), /Internes Stichwort/);
    await h.click('#context5 .dismiss');
    const guest = await c.newPage();
    await guest.goto(await h.evaluate(() => urlWith('join=' + room)));
    await guest.waitForSelector('#signal5 button');
    await guest.getByRole('button', { name: 'Unklar', exact: true }).click();
    await remote.waitForFunction(() => $('remote5').textContent.includes('Unklar 1'));
    await remote.getByRole('button', { name: 'Weiter' }).click();
    await h.waitForFunction(() => round === 2);
    await remote.waitForFunction(() => remoteView5.round === 2);
    await remote.getByRole('button', { name: 'Weiter' }).click();
    await h.waitForFunction(() => round === 3);
    await h.click('#analytics5');
    await h.locator('#compareControls5 select').nth(1).selectOption('2');
    await h.locator('#compareControls5 select').nth(2).selectOption('3');
    await h.click('#compareActions5 .primary');
    await stage.waitForFunction(() => lastScreen.analysis5?.mode === 'compare');
    assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('Internes Stichwort'))));
    await h.click('#return5');
    await h.click('#remoteOpen5');
    await h.getByText('Zugriff widerrufen', { exact: true }).click();
    await remote.waitForFunction(() => sessionEnded);
    await h.click('#qaTab');
    await h.check('#qaAuto');
    await guest.click('#gQA');
    for (const text of ['Mehr Präsenz im Büro', 'Weniger Präsenz im Büro']) {
      await guest.fill('#postText', text);
      await guest.click('#post');
      await guest.waitForFunction(() => $('postText').value === '');
    }
    await h.waitForFunction(() => released().length === 2);
    await h.locator('#published').getByText('Zusammenführen', { exact: true }).first().click();
    assert.match(await h.textContent('#warning5'), /Richtung/);
    await h.locator('#associate5').getByText('Gegenposition').click();
    await guest.waitForFunction(() => [...guestFeed.values()].every((x) => x.related?.length));
    await h.click('#qaTools5');
    await h.locator('#contextBody5').getByText('Fokus', { exact: true }).first().click();
    await stage.waitForFunction(() => lastScreen.wall?.length === 1);
    await h.click('#qaTools5');
    await h.getByText('Beantwortet & weiter', { exact: true }).click();
    await h.waitForFunction(() => released().filter((x) => x.answered).length === 1);
    await h.click('#reports');
    await h.click('#insights5');
    await h.locator('#contextBody5 summary').first().click();
    await h.locator('#contextBody5').getByText('Zuständigkeit').first().click();
    await h.locator('#contextBody5 textarea').fill('Nächster Schritt');
    await h.click('#contextBody5 .primary');
    assert(await h.evaluate(() => [...posts.values()].some((p) => p.task5?.note === 'Nächster Schritt')));
    assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('Nächster Schritt'))));
    const result = await h.evaluate(() => {
      const pair = ['Mehr Präsenz im Büro', 'Weniger Präsenz im Büro'];
      const makeActions = (pair) =>
        actions4({
          q: { slide: { parts: [{ kind: 'short' }] } },
          votes: new Map(pair.map((x, i) => [i, [x]])),
          approved: new Set([0, 1])
        }).map((x) => x.count);
      const items = pair.map((x) => makeCard(makeQuestion('single', x, ['A', 'B']), 1));
      perTab = true;
      for (const c of items) {
        c.opened = 1;
        for (let i = 0; i < 10; i++) c.votes.set(i, i >= 5 ? 2 : 1);
      }
      const run = (mode) => analyze5({ mode, first: items[0], second: items[1] });
      const yes = run('flow');
      drawAnalysis5(document.createElement('div'), yes);
      items[1].votes.delete(0);
      return [
        makeActions(pair),
        makeActions(pair.reverse()),
        !!yes,
        !!run('segment'),
        !!run('flow'),
        !!run('compare'),
        conflict5('Standort Berlin schließen?', 'Standort Hamburg schließen?')
      ];
    });
    assert.deepEqual(result.slice(0, 6), [[1, 1], [1, 1], true, false, false, true]);
    assert(result[6]);
    assert.deepEqual(errors, []);
    console.log(
      'PASS remote, notes, revocation, slides, live comparison, actions, contradictions, signal and group privacy'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
