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
    await h.click('#add');
    await h.click('#type-text');
    await h.fill('#entry', 'Rückmeldung');
    await h.click('#submit');
    await h.click('#go');
    await h.waitForFunction(() => peer?.open);
    const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
    await stage.waitForFunction(() => !!lastScreen);
    const join = await h.evaluate(() => urlWith('join=' + room));
    const guest = async () => {
      const p = await c.newPage();
      await p.goto(join);
      await p.click('#gQA');
      return p;
    };
    const a = await guest(),
      b = await guest();
    async function ask(g, text) {
      await g.fill('#postText', text);
      await g.click('#post');
      await g.waitForFunction(() => $('postText').value === '');
      assert.match(await g.textContent('#postStatus'), /wartet auf Freigabe/);
    }
    const check = async (n) =>
      h.waitForFunction((n) => $('reviewNow5').textContent === 'Freigaben (' + n + ')', n);
    await ask(a, 'Termine für den Pilotbetrieb?');
    await check(1);
    assert(await h.isVisible('#reviewNow5'));
    assert.equal(await b.locator('#questionsFeed article').count(), 0);
    assert(!(await stage.isVisible('#reviewNow5')));
    assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('Pilotbetrieb'))));
    await h.click('#expand');
    await h.click('#reviewNow5');
    await h.locator('#checkList5').getByText('Freigeben', { exact: true }).click();
    await check(0);
    await a.waitForFunction(() => $('postStatus').textContent.includes('veröffentlicht'));
    await b.getByRole('button', { name: 'Kommentieren', exact: true }).click();
    await b.fill('#commentBody', 'Auch nächste Woche?');
    await b.click('#commentForm .primary');
    await check(1);
    await h.locator('#checkList5').getByText('Ablehnen', { exact: true }).click();
    await b.waitForFunction(
      () => $('postStatus').textContent === 'Dein Kommentar wurde nicht veröffentlicht.'
    );
    await h.click('#check5 .row .dismiss');
    await h.click('#expand');
    await h.click('#qaTab');
    await h.click('#inviteTeam');
    const mod = await c.newPage();
    await mod.goto(await h.inputValue('#teamLink'));
    await mod.waitForFunction(() => online);
    await h.click('#teamDialog .dismiss');
    await ask(a, 'Zusätzliche Fragerunde?');
    await mod.waitForFunction(() => $('reviewNow5').textContent === 'Freigaben (1)');
    await mod.click('#reviewNow5');
    await mod.click('#checkList5 .primary');
    await a.waitForFunction(() => $('postStatus').textContent.includes('veröffentlicht'));
    await mod.click('#check5 .row .dismiss');
    await b
      .locator('#questionsFeed article')
      .filter({ hasText: 'Zusätzliche Fragerunde' })
      .getByText('Kommentieren', { exact: true })
      .click();
    await b.fill('#commentBody', 'Platz für Rückfragen');
    await b.click('#commentForm .primary');
    await b.waitForFunction(() => $('mine5').textContent.includes('1 in Prüfung'));
    await check(1);
    await mod
      .locator('#published article')
      .filter({ hasText: 'Zusätzliche Fragerunde' })
      .getByText('Entfernen', { exact: true })
      .click();
    await check(0);
    await b.waitForFunction(
      () =>
        $('mine5').textContent.includes('0 in Prüfung') && $('postStatus').textContent.includes('entfernt')
    );
    await h.click('#present');
    await h.click('#start');
    await a.click('#gVote');
    await a.fill('#typedAnswer', 'Mehr Zeit für Fragen');
    await a.click('#send');
    await check(1);
    await ask(b, 'Schulungstermine?');
    await check(2);
    await mod.waitForFunction(() => $('reviewNow5').textContent === 'Freigaben (1)');
    await mod.click('#reviewNow5');
    assert(!(await mod.locator('#checkList5').getByText('Mehr Zeit für Fragen').count()));
    assert.equal(await mod.locator('#checkList5 article').count(), 1);
    await mod.click('#check5 .row .dismiss');
    await h.click('#reports');
    await h.click('#reviewNow5');
    for (const w of [320, 375, 780]) {
      await h.setViewportSize({ width: w, height: 820 });
      assert(await h.evaluate(() => $('check5').scrollWidth <= $('check5').clientWidth));
    }
    assert.equal(await h.locator('#checkList5 article').count(), 2);
    await h.locator('#checkList5 .primary').first().click();
    await h.locator('#checkList5 .primary').first().click();
    await check(0);
    await a.waitForFunction(() => $('result').textContent.includes('Freigegeben'));
    await b.waitForFunction(() => $('postStatus').textContent.includes('veröffentlicht'));
    await h.click('#check5 .row .dismiss');
    await h.click('#present');
    await h.click('#review');
    await h.locator('#toReview').getByText('Zurückziehen', { exact: true }).click();
    await h.click('#modClose');
    await a.waitForFunction(
      () => $('result').textContent.includes('nicht freigegeben') && confirmed === null
    );
    await h.click('#lock');
    await a.waitForFunction(() => guestInfo.locked);
    await h.click('#lock');
    await a.waitForFunction(() => !guestInfo.locked);
    await a.fill('#typedAnswer', 'Zweiter Versuch');
    await a.click('#send');
    await check(1);
    await h.click('#reviewNow5');
    await h.locator('#checkList5').getByText('Ablehnen', { exact: true }).click();
    await check(0);
    await a.waitForFunction(
      () => $('result').textContent.includes('nicht freigegeben') && confirmed === null
    );
    await h.click('#check5 .row .dismiss');
    await h.click('#qaTab');
    await h.click('#qaTools5');
    await h.getByText(/100 Punkte auf/).click();
    assert(!(await h.isVisible('#changeFormat')));
    await h.click('#apply');
    assert(await h.evaluate(() => !!active().q.slide.fromQA5));
    const report = await h.evaluate(() => [reportSelection(), report()]);
    assert(!JSON.stringify(report).includes('Pilotbetrieb'));
    assert(!JSON.stringify(report).includes('Schulungstermine'));
    assert.deepEqual(errors, []);
    console.log(
      'PASS prominent Freigaben on live, focus, reports and phone widths, guest approval, rejection, Q&A and free text, safe prioritisation export'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
