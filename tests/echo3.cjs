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

    await h.click('#themeSetup');
    await h.fill('#venue', 'Campusforum');
    await h.getByText('Ozean', { exact: true }).click();
    await h.locator('#themeDialog .primary').click();
    await h.click('#only');
    await h.click('#qaSetup');
    await h.fill('#access', 'code-demo-123');
    await h.selectOption('#top', '5');
    await h.fill('#blocked', 'Testwort');
    await h.locator('#qaConfig .primary').click();
    await h.click('.more summary');
    await h.check('#withText');
    await h.click('#go');
    await h.waitForFunction(() => peer?.open);
    await h.click('#copy');
    const join = await h.evaluate(() => window.copied);
    assert(!join.includes('code-demo-123'));
    const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
    await stage.waitForFunction(() => !!lastScreen);
    assert.equal(await stage.textContent('#sessionLabel'), 'Campusforum');
    await h.click('#qaTab');
    await h.click('#inviteTeam');
    const link = await h.inputValue('#teamLink');
    const mod = await c.newPage();
    await mod.goto(link);
    await mod.waitForFunction(() => online);
    const wrong = await c.newPage();
    await wrong.goto(link.slice(0, -1) + (link.endsWith('f') ? '0' : 'f'));
    await wrong.waitForFunction(() => sessionEnded);
    assert.equal(await wrong.evaluate(() => posts.size), 0);
    await wrong.close();
    await h.click('#teamDialog .dismiss');
    async function enter(wrong = false) {
      const g = await c.newPage();
      await g.setViewportSize({ width: 375, height: 820 });
      await g.goto(join);
      await g.waitForSelector('#gate[open]');
      if (wrong) {
        await g.fill('#code', 'wrong-code');
        await g.click('#unlock button');
        await g.waitForSelector('#gateError:not(:empty)');
        assert.equal(await g.evaluate(() => online), false);
      }
      await g.fill('#code', 'code-demo-123');
      await g.click('#unlock button');
      await g.waitForFunction(() => online);
      return g;
    }
    const a = await enter(true),
      b = await enter(),
      d = await enter(),
      f = await enter();
    const ask = async (g, t) => {
      await g.fill('#postText', t);
      await g.click('#post');
      await g.waitForFunction(() => $('postText').value === '');
    };
    await a.fill('#qaName', 'Mia');
    const original = 'Ich würde gerne wissen, ob Frau Müller 2027 nicht dabei ist?';
    await a.fill('#postText', original);
    assert.equal(await a.textContent('#shortPreview5'), 'Kürzer · Ist Frau Müller 2027 nicht dabei?');
    assert.equal(await a.inputValue('#postText'), original);
    await a.click('#shortApply5');
    assert.equal(await a.inputValue('#postText'), 'Ist Frau Müller 2027 nicht dabei?');
    await a.click('#shortApply5');
    assert.equal(await a.inputValue('#postText'), original);
    await a.fill('#postText', 'Könnten Sie bitte erklären, warum die Kosten nicht um 2,5 % sinken?');
    assert.equal(
      await a.textContent('#shortPreview5'),
      'Kürzer · Könnten Sie erklären, warum die Kosten nicht um 2,5 % sinken?'
    );
    await a.fill('#postText', 'Wann geht es los?');
    assert.equal(await a.isVisible('#shortQuestion5'), false);
    await a.fill('#postText', 'Meine Frage: Wann startet unser Pilotprojekt in Berlin?');
    await a.click('#shortApply5');
    assert.equal(await a.inputValue('#postText'), 'Wann startet unser Pilotprojekt in Berlin?');
    assert.equal(await a.textContent('#postStatus'), '');
    assert.equal(await h.evaluate(() => posts.size), 0);
    await a.click('#post');
    await a.waitForFunction(() => !$('postText').value && $('shortQuestion5').hidden);
    await mod.click('#inbox .primary');
    await b.waitForFunction(() => guestFeed.size === 1);
    await b.fill('#postText', 'Wann startet das Pilotprojekt in Berlin?');
    assert(await b.isVisible('#similarGuest button'));
    await ask(b, 'Wann startet das Pilotprojekt in Berlin?');
    await h.click('#inbox .primary');
    await h.waitForFunction(() => released().length === 2);
    const card = (g, t) => g.locator('#questionsFeed article').filter({ hasText: t });
    for (const [g, t] of [
      [d, 'unser'],
      [d, 'das Pilotprojekt'],
      [f, 'das Pilotprojekt']
    ]) {
      await card(g, t).getByRole('button', { name: 'Unterstützen', exact: true }).click();
      await card(g, t).getByText('Unterstützt ✓').waitFor();
    }
    await card(b, 'unser').getByText('Kommentieren').click();
    await b.fill('#commentBody', 'Auch für Hamburg?');
    await b.click('#commentForm .primary');
    await mod.locator('#inbox article').filter({ hasText: 'Hamburg' }).getByText('Freigeben').click();
    await h
      .locator('#published article')
      .filter({ hasText: 'unser' })
      .getByText('Ähnliche Frage bündeln')
      .click();
    assert.match(await h.textContent('#mergeCount'), /2 gemeinsame Stimmen · 1 doppelt/);
    await h.click('#mergeConfirm');
    await stage.waitForFunction(() => lastScreen.wall.length === 1 && lastScreen.wall[0].likes === 2);
    assert(
      await stage.evaluate(
        () =>
          lastScreen.wall[0].comments[0].text.includes('Hamburg') &&
          !JSON.stringify(lastScreen).includes('das Pilotprojekt')
      )
    );
    await mod.getByRole('button', { name: 'Fragen trennen' }).click();
    await h.waitForFunction(() => released().length === 2);
    await stage.waitForFunction(() => lastScreen.wall.length === 2);
    assert.deepEqual(await stage.evaluate(() => lastScreen.wall.map((p) => p.likes).sort()), [1, 2]);
    await h
      .locator('#published article')
      .filter({ hasText: 'unser' })
      .getByText('Ähnliche Frage bündeln')
      .click();
    await h.click('#mergeConfirm');
    await h.waitForFunction(() => released().length === 1);
    await d.waitForFunction(() => guestFeed.size === 1);
    await d.click('#questionsFeed button[aria-pressed=true]');
    await h.waitForFunction(() => released()[0].likes === 1);
    await d.reload();
    await d.waitForSelector('#gate[open]');
    await d.fill('#code', 'code-demo-123');
    await d.click('#unlock button');
    await d.waitForFunction(() => online && guestFeed.size === 1);
    assert.deepEqual(await d.evaluate(() => [...guestFeed.values()].map((q) => q.liked)), [false]);
    await mod.check('#qaAuto');
    await h.waitForFunction(() => settings.automatic);
    await ask(b, 'Testwort bleibt privat');
    await mod.waitForSelector('#inbox .primary');
    for (const t of [
      'Wie hoch ist das Budget?',
      'Wer koordiniert das Training?',
      'Gibt es Unterlagen zum Download?',
      'Welches Team ist dabei?',
      'Wie lange dauert der Test?',
      'Wann kommen die Ergebnisse?'
    ])
      await ask(a, t);
    await stage.waitForFunction(() => lastScreen.wall.length === 5 && lastScreen.wall[0].likes === 1);
    assert.equal(await h.evaluate(() => released().length), 7);
    await mod.selectOption('#wallSize', '10');
    await stage.waitForFunction(() => lastScreen.wall.length === 7);
    assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('Testwort'))));
    assert(await mod.evaluate(() => [...posts.values()].every((p) => !p.author && !p.liked && !p.authors)));

    await h.click('#inviteTeam');
    await h.click('#revokeTeam');
    await mod.waitForFunction(() => sessionEnded);
    assert.equal(await mod.evaluate(() => posts.size), 0);
    const data = await h.evaluate(() => report());
    assert.equal(data.qa.gebuendelt, 1);
    assert.equal(data.qa.kommentare, 1);
    assert.equal(data.qa.unterstuetzung, 1);
    assert(!JSON.stringify(data).includes('Testwort'));
    assert(!JSON.stringify(data).includes('Mia'));
    assert.deepEqual(errors, []);
    console.log('PASS access, co-host, votes, merge, comments, moderation, Top 5/10, reconnect, privacy');
    await h.click('#assistQA');
    await h.locator('#analysisList article input').first().fill('Pilotprojekt');
    await h.click('#applyAnalysis');
    await stage.waitForFunction(() => lastScreen.wall.some((p) => p.topic === 'Pilotprojekt'));
    await h.click('#present');
    await h.click('#inviteTools');
    async function collect(key, file) {
      const [dl] = await Promise.all([h.waitForEvent('download'), h.click('#' + key)]);
      assert(dl.suggestedFilename().endsWith(path.extname(file)));
      return fs.readFileSync(await dl.path());
    }
    assert.equal((await collect('qrExport', 'qr3.png')).readUInt32BE(), 0x89504e47);
    await h.click('#share3 .dismiss');
    const hub = await c.newPage();
    await hub.goto(base);
    await hub.click('#roomsSetup');
    await hub.click('#roomList');
    await hub.locator('#activeRooms button').click();
    const lobby = await c.newPage();
    await lobby.goto(await hub.evaluate(() => window.copied));
    await lobby.getByRole('button', { name: /Campusforum/ }).waitFor();
    await hub.close();
    await lobby.close();
    for (const width of [320, 375, 768, 1280]) {
      await h.setViewportSize({ width, height: 800 });
      await h.click('#qaTab');
      assert(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'host Q&A ' + width);
    }
    await h.click('#reports');
    await h.click('#exportMore');
    assert.equal((await collect('xlsx', 'Book3.xlsx')).readUInt16BE(), 0x504b);
    assert.equal((await collect('pngFile', 'bar3.png')).readUInt32BE(), 0x89504e47);
    await h.uncheck('#includeQA');
    const raw = await collect('jsonSelection', 'private3.json');
    assert(!raw.toString().includes('Pilotprojekt'));
    assert(!JSON.parse(raw).qa);
    assert.deepEqual(errors, []);
    console.log('PASS lobby, moderation topics, QR, XLSX, PNG and privacy choices');
    await h.click('#exportDialog .dismiss');
    await h.click('#qaTab');
    await h.locator('#published article').filter({ hasText: 'unser' }).getByText('Nachfrage starten').click();
    await h.waitForSelector('#editor[open]');
    await h.click('#apply');
    await a.waitForSelector('.flow4 .rates button');
    assert(await a.isVisible('#guestPoll'));
    for (const [g, index, match, answer, ending] of [
      [a, 0, /1 von 5 Punkten/, 'Mehr Zeit', 'Hinweis'],
      [b, 4, /5 von 5 Punkten/, 'Freie Zeiteinteilung', 'Beispiel'],
      [f, 2, /Verbesserungspotenzial/, 'Genauer planen', 'Anregung']
    ]) {
      await g.locator('.flow4 .rates button').nth(index).click();
      await g.click('.next4');
      assert.match(await g.textContent('.flow4 h3'), match);
      await g.locator('.flow4 input').fill(answer);
      await g.click('.next4');
      await g.click('#send');
      await g.locator('.end4').filter({ hasText: ending }).waitFor();
    }
    await h.waitForFunction(() => active().votes.size === 3);
    assert.deepEqual(await h.evaluate(() => report().runden[0].verlauf.map((x) => x.gesendet)), [3, 1, 1, 1]);
    assert(!JSON.stringify(await h.evaluate(() => report())).includes('Mehr Zeit'));
    await h.click('#review');
    for (let j = 0; j < 3; j++) await h.locator('#toReview .primary').first().click();
    await h.click('#modClose');
    await h.click('#reports');
    await h.waitForSelector('#tasks4 .field');
    assert.equal(await h.locator('#tasks4 label.field').filter({ hasText: 'Maßnahme' }).count(), 3);
    await h.locator('#tasks4 .field input').first().fill('Zeitfenster anpassen');
    await h.evaluate(() => {
      const field = document.activeElement,
        c = active();
      c.votes.set('test', [2, 'Mehr Zeit', null, null]);
      c.approved.add('test');
      summaryView();
      if (document.activeElement !== field) throw Error('Live update stole focus');
      c.approved.delete('test');
      c.votes.delete('test');
      field.blur();
      summaryView();
    });
    const [download] = await Promise.all([
      h.waitForEvent('download'),
      h.getByText('Maßnahmenliste herunterladen').click()
    ]);
    assert(fs.readFileSync(await download.path(), 'utf8').includes('Zeitfenster anpassen'));
    await h.click('#exportMore');
    await h.uncheck('#includeQA');
    assert(!(await h.evaluate(() => JSON.stringify(reportSelection()))).includes('Pilotprojekt'));
    await h.click('#exportDialog .dismiss');
    console.log('PASS split from helper, Q&A follow-up, all three paths, step counts, approved actions');

    await h.click('#present');
    await h.click('#finish');
    const h2 = await c.newPage();
    await h2.goto(base);
    await h2.click('.more summary');
    await h2.check('#perTab');
    await h2.click('#go');
    await h2.waitForFunction(() => peer?.open);
    await h2.click('#copy');
    const user = await c.newPage();
    await user.goto(await h2.evaluate(() => window.copied));
    await user.waitForFunction(() => online);
    assert.match(await user.textContent('#policy'), /Tabweiser/);
    await user.locator('#choices button').last().click();
    await user.click('#send');
    await h2.waitForFunction(() => active().votes.size === 1);
    const rows = await h2.evaluate(() => privateBreakdown());
    assert.equal(rows.length, 2);
    assert.equal(rows[1][3], '5');
    assert.equal(rows[1][0], 'Tab 1');
    assert(await h2.isHidden('#audioPanel'));
    assert.deepEqual(errors, []);
    console.log('PASS individual export opt-in');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
