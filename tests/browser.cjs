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
    await h.waitForSelector('#queue textarea');
    const extra = await c.newPage();
    await extra.goto(base);
    await extra.setViewportSize({ width: 360, height: 800 });
    await extra.click('#formats');
    assert.equal(await extra.locator('.tileBtn').count(), 23);
    assert(await extra.evaluate(() => $('library').scrollWidth <= $('library').clientWidth));
    await extra.click('#library .dismiss');
    await extra.close();
    const kinds = await h.evaluate(() => groups.flatMap((g) => g[1].split(' ')));
    assert.equal(kinds.length, 23);
    for (const k of kinds.slice(1)) {
      await h.click('#add');
      await h.click('.tileBtn[data-kind=' + k + ']');
      if (['image', 'pin'].includes(k)) {
        await h.setInputFiles(
          '#editBody input[type=file]',
          path.join(__dirname, '..', 'Echo-Vorschau.png')
        );
        await h.waitForSelector('#editBody img');
        if (k === 'pin') await h.click('#editBody .pinBox');
      }
      if (k === 'video') await h.fill('#editBody input[type=url]', 'https://example.test/clip.mp4');
      if (k === 'qa') await h.getByText('Beiträge erst nach Freigabe zeigen').check();
      if (k === 'guess') await h.locator('#editBody input[type=number]').last().fill('90');
      if (k === 'choice') await h.locator('#editBody .optionRow input[type=checkbox]').first().check();
      await h.click('#preview');
      await h.waitForSelector('#tryout[open]');
      await h.click('#tryout .dismiss');
      await h.click('#apply');
      await h.locator('#editor').waitFor({ state: 'hidden' });
    }
    console.log('PASS editor and preview for all additional slides');
    await h.click('#savePlan');
    await h.locator('#draftInfo').filter({ hasText: 'lokal gespeichert' }).waitFor();
    await h.reload();
    await h.click('#loadPlan');
    await h.locator('#draftInfo').filter({ hasText: 'Entwurf geladen' }).waitFor();
    assert.equal(await h.locator('#queue textarea').count(), kinds.length);
    await h.check('#allowFeed');
    await h.check('#checkFeed');
    await h.check('#preSave');
    await h.click('#go');
    await h.waitForSelector('#qr svg');
    await h.click('#copy');
    const url = await h.evaluate(() => window.copied);
    await h.locator('#state').filter({ hasText: 'Bereit zum Beitritt' }).waitFor();
    const g = await c.newPage();
    await g.setViewportSize({ width: 375, height: 812 });
    await g.goto(url);
    let seen = 0;
    for (const [i, k] of kinds.entries()) {
      if (i) await h.click('#start');
      await g.waitForFunction(([k, i]) => online && slide.kind === k && round === i + 1, [k, i]);
      assert(
        await g.evaluate(
          () => !['target', 'solution', 'correct', 'solutions'].some((key) => key in slide)
        )
      );
      if (k === 'classic') {
        await g.click('#audience');
        await g.fill('#askText', 'Wann ist Pause?');
        await g.click('#ask');
        await g.locator('#asked').filter({ hasText: 'Freigabe' }).waitFor();
        assert(!(await g.textContent('#feed')).includes('Pause'));
        await h.click('#audience');
        await h.click('#reviewFeed');
        await h.getByText('Freigeben', { exact: true }).click();
        await h.click('#moderation .dismiss');
        await h.click('#closeFeed');
        await g.locator('#feed').filter({ hasText: 'Pause' }).waitFor();
        await g.click('#feed button');
        await g.click('#closeFeed');
      }
      if (['quiz', 'written'].includes(k)) {
        assert.equal(await g.isDisabled('#send'), true);
        await h.click('#lock');
        await g.waitForFunction(() => !waiting);
      }
      const v = g.locator('#voting');
      const op = (index) => v.locator('.answers button').nth(index).click();
      switch (k) {
        case 'rating':
        case 'classic':
          await v.locator('.rates button').last().click();
          break;
        case 'choice':
          await op(0);
          break;
        case 'multi':
          await op(0);
          await op(2);
          break;
        case 'scales':
          for (const b of await v.locator('input[type=range]').all()) await b.press('End');
          break;
        case 'cloud':
          await v.locator('input').first().fill('Idee');
          await v.locator('button').first().click();
          await v.locator('input').last().fill('Mut');
          break;
        case 'open':
        case 'qa':
        case 'ideas':
          await v.locator('textarea').fill('<b>Ein Vorschlag</b>');
          break;
        case 'rank':
          await op(2);
          await op(1);
          break;
        case 'points':
          await g.click('#send');
          assert.match(await g.textContent('#result'), /100/);
          await v.getByText('Gleich verteilen').click();
          break;
        case 'grid':
          await v.locator('.xy').click({ position: { x: 50, y: 30 } });
          await v.locator('.xy').click({ position: { x: 130, y: 60 } });
          await v.locator('.xy').click({ position: { x: 210, y: 120 } });
          break;
        case 'guess':
          await v.locator('input').fill('90');
          break;
        case 'pin':
          await v.locator('.pinBox').click();
          break;
        case 'form':
          await v.locator('input[type=text]').fill('FORM_PRIVATE');
          await v.locator('input[type=email]').fill('form@example.test');
          break;
        case 'survey':
          await v.locator('.rates button').nth(2).click();
          await v.locator('textarea').fill('Weiter so!');
          break;
        case 'quiz':
          await v.locator('input').first().fill('Gast A');
          await op(1);
          break;
        case 'written':
          await v.locator('input').last().fill('  roma  ');
          break;
        case 'podium':
          assert.match(await g.textContent('#guestBoard'), /Gast A/);
          break;
        default:
          await v.locator('.reactions button').first().click();
      }
      if (k !== 'podium') {
        assert(await g.evaluate(() => accepts(slide, readAnswer())), 'invalid UI ' + k);
        await g.click('#send');
        await g.locator('#result').filter({ hasText: '✓' }).waitFor();
        assert.equal(await h.textContent('#total'), '1');
      }
      if (k === 'rating') {
        const other = await c.newPage();
        await other.goto(url);
        await other.waitForFunction(() => online && slide.kind === 'rating');
        await other.locator('#voting .rates button').first().click();
        await other.click('#send');
        await h.waitForFunction(() => votes.size === 2);
        assert.equal(await h.evaluate(() => summary().mean), 3);
        await other.locator('#voting .rates button').nth(2).click();
        await other.click('#send');
        await h.waitForFunction(() => summary().mean === 4);
        await other.reload();
        await other.waitForFunction(() => online && confirmed === 3);
        assert.equal(await h.textContent('#total'), '2');
        await other.close();
        await g.click('#audience');
        assert.match(await g.textContent('#feed'), /Pause/);
        await g.click('#closeFeed');
        await h.click('#share');
        await g.locator('#shared').filter({ hasText: 'Live-Ergebnis' }).waitFor();
        await h.click('#hideVotes');
        await g.locator('#shared details').waitFor({ state: 'detached' });
        await h.click('#hideVotes');
        await h.click('#share');
      }
      if (k === 'classic') {
        const audio = await h.evaluate(async () => {
          const pack = packetFor(1, '0123abcd', 1);
          ctx = new OfflineAudioContext(1, 96000, 48000);
          transmit(pack);
          const samples = (await ctx.startRendering()).getChannelData(0);
          ctx = null;
          const received = [];
          new Decoder(48000, (p) => {
            received.push(p);
            receive(p);
          }).push(samples);
          return received.length === 1 && received[0] === pack;
        });
        assert(audio);
        assert.equal(await h.textContent('#total'), '2');
        assert.equal(await h.textContent('#avg'), '3,0');
      }
      if (k === 'open') await h.click('#phase');
      if (k === 'qa') {
        assert(!(await g.textContent('#guestBoard')).includes('Vorschlag'));
        assert(!(await h.textContent('#results')).includes('Vorschlag'));
        await h.click('#moderate');
        await h.getByText('Freigeben', { exact: true }).click();
        await h.click('#moderation .dismiss');
      }
      if (['open', 'ideas', 'qa'].includes(k)) {
        await g.locator('#guestBoard .reactions button').first().click();
        await h.waitForFunction(() => ranked()[0].likes === 1);
        assert.equal(
          await h.locator('#results .noteCard b').filter({ hasText: 'Ein Vorschlag' }).count(),
          0
        );
      }
      if (k === 'survey') {
        await h.click('#hideVotes');
        await h.selectOption('#part', '1');
        assert.match(await h.textContent('#results'), /Weiter so!/);
      }
      if (k === 'form') assert(!(await h.textContent('#results')).includes('FORM_PRIVATE'));
      if (['choice', 'quiz', 'written', 'pin', 'guess'].includes(k)) {
        await h.click('#solve');
        await g.waitForFunction(() => locked);
        assert.match(await g.textContent('#feedback'), /Richtig!/);
      }
      if (['quiz', 'written'].includes(k)) {
        await h.click('#scores');
        assert.match(await h.textContent('#results'), /Gast A/);
        await h.click('#scores');
      }
      const opts = await h.locator('#layout option').evaluateAll((a) => a.map((e) => e.value));
      for (const key of opts) {
        if (opts.length > 1) await h.selectOption('#layout', key);
        seen++;
        assert.deepEqual(errors, []);
      }
      assert(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile ' + k);
      console.log('PASS', k, opts.length);
    }
    assert(types.has('OFFER') && types.has('ANSWER'));
    await h.click('#finish');
    await g.locator('#gquestion').filter({ hasText: 'Vielen Dank!' }).waitFor();
    const download = async (fmt) => {
      const [dl] = await Promise.all([h.waitForEvent('download'), h.click('#' + fmt)]);
      return fs.readFileSync(await dl.path(), 'utf8');
    };
    const raw = await download('json'),
      report = JSON.parse(raw),
      csv = await download('csv');
    assert.equal(report.publikumsfragen[0].likes, 1);
    assert.deepEqual(
      report.runden.map((r) => r.typ),
      kinds
    );
    assert.equal(report.runden.find((r) => r.typ === 'multi').ergebnis.rows[2].value, 1);
    assert.equal(report.runden.find((r) => r.typ === 'qa').ergebnis.entries[0].likes, 1);
    assert(csv.includes('FORM_PRIVATE'));
    assert(!raw.includes(await g.evaluate(() => identity.slice(0, 8))));
    assert(!(await h.textContent('#tables')).includes('FORM_PRIVATE'));
    await h.reload();
    await h.click('#reports');
    await h.click('#archive');
    await h.locator('#historyList article summary').first().click();
    assert(!(await h.textContent('#historyList')).includes('FORM_PRIVATE'));
    console.log(
      'PASS all',
      kinds.length,
      'formats and',
      seen,
      'layouts, archive, actual CSV and JSON files'
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
