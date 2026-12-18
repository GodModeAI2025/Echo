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
    await h.waitForSelector('#queue .editQ');
    const extra = await c.newPage();
    await extra.goto(base);
    await extra.setViewportSize({ width: 360, height: 800 });
    await extra.click('#allFormats');
    assert.equal(await extra.locator('.tileBtn').count(), 34);
    assert(await extra.evaluate(() => $('library').scrollWidth <= $('library').clientWidth));
    await extra.click('.tileBtn[data-kind=choice]');
    for (const width of [320, 360, 375, 500, 768, 1024, 1440]) {
      await extra.setViewportSize({ width, height: 812 });
      assert(
        await extra.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            $('editBody').scrollWidth <= $('editBody').clientWidth
        ),
        'editor width ' + width
      );
    }
    await extra.click('#editor .dismiss');
    await extra.click('#add');
    await extra.click('#type-single');
    await extra.fill('#entry', 'Farben');
    await extra.locator('#optionInputs input').first().fill('Rot');
    await extra.locator('#optionInputs input').last().fill('Blau');
    await extra.click('#extendedEdit');
    await extra.click('#apply');
    assert.deepEqual(await extra.evaluate(() => plan.at(-1).slide.opts), ['Rot', 'Blau']);
    await extra.close();
    const kinds = await h.evaluate(() => groups.flatMap((g) => g[1].split(' ')));
    assert.equal(kinds.length, 34);
    for (const k of kinds) {
      if (k === 'classic') {
        await h.click('.editQ');
        await h.click('#extendedEdit');
      } else {
        await h.click('#allFormats');
        await h.click('.tileBtn[data-kind=' + k + ']');
      }
      if (['image', 'pin'].includes(k)) {
        await h.setInputFiles('#editBody input[type=file]', path.join(__dirname, '..', 'Echo-Vorschau.png'));
        await h.waitForSelector('#editBody img');
        if (k === 'pin') await h.click('#editBody .pinBox');
      }
      if (k === 'video') await h.fill('#editBody input[type=url]', 'https://example.test/clip.mp4');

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
    await h.locator('#draftInfo').filter({ hasText: 'Browser gespeichert' }).waitFor();
    await h.reload();
    await h.click('#loadPlan');
    await h.locator('#draftInfo').filter({ hasText: 'Entwurf geladen' }).waitFor();
    assert.equal(await h.locator('#queue .editQ').count(), kinds.length);
    await h.click('.more summary');
    await h.check('#phoneResults');
    await h.check('#withText');
    await h.check('#withForms');
    await h.check('#preSave');
    await h.click('#go');
    await h.waitForSelector('#qr svg');
    await h.click('#copy');
    const url = await h.evaluate(() => window.copied);
    await h.locator('#state').filter({ hasText: 'Bereit zum Beitritt' }).waitFor();
    const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
    await stage.waitForFunction(() => typeof lastScreen !== 'undefined' && !!lastScreen);
    const g = await c.newPage();
    await g.setViewportSize({ width: 375, height: 812 });
    await g.goto(url);
    let seen = 0;
    for (const [i, k] of kinds.entries()) {
      console.log('Testing', k);
      if (i) await h.click('#start');
      await g.waitForFunction((i) => online && round === i + 1, i);
      await stage.waitForFunction((i) => lastScreen.round === i + 1, i);
      if (['quiz', 'written', 'sequence', 'categories', 'pairs', 'gaps'].includes(k)) {
        assert(await g.evaluate(() => guestInfo.waiting && !guestInfo.slide));
        assert(await stage.evaluate(() => !lastScreen.slide));
        await h.click('#lock');
        await g.waitForFunction(() => !guestInfo.waiting);
      }
      assert.equal(await g.evaluate(() => guestQ.slide.kind), k);
      assert(
        await g.evaluate(
          () => !['target', 'solution', 'correct', 'solutions'].some((key) => key in guestQ.slide)
        )
      );
      if (k === 'video') {
        // Only use a placeholder in the isolated local page, never fetch a video.
        await stage.evaluate(() => {
          window.testPlayer = document.createElement('video');
          testPlayer.className = 'player';
          $('resultArea').append(testPlayer);
        });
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
        case 'nps':
          await v.locator('.rates button').last().click();
          break;
        case 'dropdown':
          await v.locator('select').selectOption('1');
          break;
        case 'checkmatrix':
          for (const field of await v.locator('fieldset').all()) await field.locator('input').first().check();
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
          assert(await g.isDisabled('#send'));
          assert(await v.getByLabel('Einen Punkt abziehen').first().isDisabled());
          await v.getByText('Gleich verteilen').click();
          assert(await v.getByLabel('Einen Punkt addieren').first().isDisabled());
          await v.getByLabel('Einen Punkt abziehen').first().click();
          assert(await g.isDisabled('#send'));
          await v.getByLabel('Einen Punkt addieren').last().click();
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
        case 'matching':
        case 'pairs':
        case 'sequence':
        case 'categories': {
          const values = {
            matching: [2, 0, 1],
            pairs: [1, 2, 0],
            sequence: [3, 2, 0, 1],
            categories: [0, 1, 0, 1]
          }[k];
          for (const [j, x] of values.entries())
            await v.locator('.assign4 select').nth(j).selectOption(String(x));
          break;
        }
        case 'gaps':
          await v.locator('input').nth(-2).fill('Roma');
          await v.locator('input').last().fill('Paris');
          break;
        case 'sketch':
          await v.locator('canvas').click();
          break;
        case 'wheel':
          await op(1);
          break;
        case 'tournament':
          for (let j = 0; j < 3; j++) await v.locator('.duel4').first().click();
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
          assert.match(await g.textContent('#voting'), /Gast A/);
          break;
        default:
          await v.locator('.reactions button').first().click();
      }
      if (k !== 'podium') {
        assert(await g.evaluate(() => accepts(guestQ.slide, choice)), 'invalid UI ' + k);
        await g.click('#send');
        await g.locator('#result').filter({ hasText: '✓' }).waitFor();
        await h.waitForFunction(() => $('total').textContent === '1');
      }
      if (k === 'video') {
        await stage.waitForFunction(
          () => lastScreen.info.total === 1 && $('resultArea').querySelector('.chartBody')
        );
        assert(await stage.evaluate(() => testPlayer.isConnected));
      }
      if (k === 'rating') {
        const other = await c.newPage();
        await other.goto(url);
        await other.waitForFunction(() => online && guestQ.slide.kind === 'rating');
        await other.locator('#voting .rates button').first().click();
        await other.click('#send');
        await h.waitForFunction(() => active().votes.size === 2);
        assert.equal(await h.evaluate(() => richResult(active()).mean), 3);
        await other.locator('#voting .rates button').nth(2).click();
        await other.click('#send');
        await h.waitForFunction(() => richResult(active()).mean === 4);
        await other.reload();
        await other.waitForFunction(() => online && confirmed === 3);
        await h.waitForFunction(() => $('total').textContent === '2');
        await other.close();
        await g.waitForSelector('#phoneSummary');
        await h.click('#show');
        await g.waitForSelector('#phoneSummary', { state: 'hidden' });
        await h.click('#show');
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
        await h.waitForFunction(() => $('total').textContent === '2');
        assert.equal(await h.textContent('#avg'), '3,0');
        await h.click('#percent');
        await stage.waitForFunction(() => $('labels').textContent.includes('50 %'));
        await h.click('#percent');
        await stage.waitForFunction(() => !$('labels').textContent.includes('%'));
      }
      if (['cloud', 'open', 'qa', 'ideas', 'survey', 'written', 'sketch'].includes(k)) {
        assert(await stage.evaluate(() => !JSON.stringify(lastScreen).includes('Vorschlag')));
        await h.click('#review');
        await h.locator('#toReview .primary').first().click();
        await h.click('#modClose');
      }
      if (k === 'open') {
        await h.click('#rateText');
        await g.waitForSelector('#voteWall .reactions button');
        await h.click('#show');
        await g.waitForFunction(() => !guestInfo.voting && !$('voting').hidden && !$('voting').inert);
        assert.equal(await g.locator('#voteWall .reactions button').count(), 0);
        await h.click('#show');
        await h.click('#rateText');
      }
      if (k === 'qa') {
        await h.evaluate(() => {
          const c = active();
          trackEntries(c, 'extra', ['Zweite Testfrage']);
          c.votes.set('extra', ['Zweite Testfrage']);
          c.approved.add('extra');
          c.entries[1].react.set('test', '▲');
          openReview(c);
        });
        await h.locator('#toReview').getByText('Zusammenführen', { exact: true }).first().click();
        assert.equal(await h.evaluate(() => boardRows(active()).length), 1);
        await h.locator('#toReview').getByText('Gruppe trennen', { exact: true }).first().click();
        assert.equal(await h.evaluate(() => boardRows(active()).length), 2);
        await h.evaluate(() => {
          const c = active();
          trackEntries(c, 'extra', []);
          c.votes.delete('extra');
          c.approved.delete('extra');
          syncBoard(c);
        });
        await h.click('#modClose');
      }
      if (k === 'wheel') {
        await h.click('#spin4');
        await stage.waitForSelector('.win4');
      }
      if (k === 'sketch') await stage.waitForSelector('.sketches4 canvas');
      if (['open', 'ideas', 'qa'].includes(k)) {
        await g.locator('#voteWall .reactions button').first().click();
        await h.waitForFunction(() => boardRows(active())[0].likes === 1);
        assert.equal(
          await h.locator('#resultArea .noteCard b').filter({ hasText: 'Ein Vorschlag' }).count(),
          0
        );
      }
      if (k === 'survey') {
        await h.click('#show');
        await h.selectOption('#subQuestion', '1');
        assert.match(await h.textContent('#resultArea'), /Weiter so!/);
      }
      if (k === 'form') {
        assert(!(await h.textContent('#resultArea')).includes('FORM_PRIVATE'));
        assert(await stage.evaluate(() => !JSON.stringify(lastScreen).includes('FORM_PRIVATE')));
        assert(await g.isHidden('#phoneSummary'));
      }
      if (
        ['choice', 'quiz', 'written', 'sequence', 'categories', 'pairs', 'gaps', 'pin', 'guess'].includes(k)
      ) {
        if (['quiz', 'written', 'sequence', 'categories', 'pairs', 'gaps'].includes(k)) {
          await h.click('#lock');
          await h.click('#show');
        } else await h.click('#answerKey');
        await g.waitForFunction(() => guestInfo.locked && guestInfo.feedback);
        assert.match(await g.textContent('#result'), /Richtig!/);
        if (k === 'pin') {
          await g.waitForSelector('#voting .target');
          await h.click('#answerKey');
          await g.waitForSelector('#voting .target', { state: 'hidden' });
          assert(await g.isDisabled('#send'));
          await h.click('#lock');
          await g.waitForFunction(() => !guestInfo.locked);
          await g.locator('#voting .pinBox').press('ArrowRight');
          assert(await g.isEnabled('#send'));
          await h.click('#answerKey');
          await g.waitForSelector('#voting .target');
        }
      }
      if (['quiz', 'written', 'sequence', 'categories', 'pairs', 'gaps'].includes(k)) {
        await h.click('#leaders');
        assert.match(await h.textContent('#resultArea'), /Gast A/);
        await h.click('#leaders');
      }
      const opts = await h.locator('#layout option').evaluateAll((a) => a.map((e) => e.value));
      for (const key of opts) {
        if (opts.length > 1) await h.selectOption('#layout', key);
        if (key === 'radar') {
          await h.waitForSelector('#resultArea .radar4');
          assert.equal(await h.locator('#resultArea .table4 tr').count(), 4);
        }
        seen++;
        assert.deepEqual(errors, []);
      }
      assert(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile ' + k);
      console.log('PASS', k, opts.length);
    }
    assert(types.has('OFFER') && types.has('ANSWER'));
    await h.click('#finish');
    await g.waitForFunction(() => sessionEnded);
    const download = async (fmt) => {
      const [dl] = await Promise.all([h.waitForEvent('download'), h.click('#' + fmt)]);
      return fs.readFileSync(await dl.path(), 'utf8');
    };
    const raw = await download('json'),
      report = JSON.parse(raw),
      csv = await download('csv');
    assert.equal(report.quiz.trefferquote, 100);
    assert(!raw.includes('Gast A'));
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
    console.log('PASS all', kinds.length, 'formats and', seen, 'layouts, archive, actual CSV and JSON files');
    assert.deepEqual(errors, []);
    await stage.close();
    await g.close();
    await h.close();
    // Load the previous format and keep both text and form export disabled.
    {
      const h = await c.newPage();
      await h.goto(base);
      await h.waitForSelector('#queue .editQ');
      await h.evaluate(async () => {
        await query('put', {
          id: 'draft',
          items: [make('cloud', 'Altformat'), make('form'), make('survey'), make('written')]
        });
      });
      await h.click('#loadPlan');
      await h.locator('#draftInfo').filter({ hasText: 'Entwurf geladen' }).waitFor();
      assert.equal(await h.locator('.editQ').count(), 4);
      assert(await h.isVisible('#formsHint'));
      await h.click('#go');
      await h.locator('#state').filter({ hasText: 'Bereit zum Beitritt' }).waitFor();
      const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
      await stage.waitForFunction(() => typeof lastScreen !== 'undefined' && !!lastScreen);
      await h.click('#copy');
      const g = await c.newPage();
      await g.goto(await h.evaluate(() => window.copied));
      await g.waitForFunction(() => online);
      await g.locator('#voting input').first().fill('Zurückgehalten');
      await g.click('#send');
      await h.waitForFunction(() => active().votes.size === 1);
      await h.click('#review');
      await h.click('#toReview .primary');
      await h.click('#modClose');
      await stage.waitForFunction(() => JSON.stringify(lastScreen).includes('Zurückgehalten'));
      assert(!(await h.evaluate(() => JSON.stringify(report()).includes('Zurückgehalten'))));
      await g.locator('#voting input').first().fill('Neue Version');
      await g.click('#send');
      await h.waitForFunction(() => active().approved.size === 0);
      await stage.waitForFunction(() => lastScreen.info.detail.rows.length === 0);
      await h.click('#start');
      await g.waitForFunction(() => round === 2);
      await g.locator('#voting input[type=text]').fill('FORM_PRIVATE');
      await g.locator('#voting input[type=email]').fill('private@example.test');
      await g.click('#send');
      await h.waitForFunction(() => active().votes.size === 1);
      assert(!(await h.evaluate(() => JSON.stringify(report()).includes('FORM_PRIVATE'))));
      assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('FORM_PRIVATE'))));
      await h.click('#start');
      await g.waitForFunction(() => round === 3);
      await g.locator('#voting .rates button').first().click();
      await g.locator('#voting textarea').fill('NURPRIVAT');
      await g.click('#send');
      await h.waitForFunction(() => active().votes.size === 1);
      assert(!(await h.evaluate(() => JSON.stringify(report()).includes('NURPRIVAT'))));
      await h.click('#start');
      await g.waitForFunction(() => round === 4);
      await h.click('#lock');
      await g.waitForFunction(() => !guestInfo.waiting);
      await g.locator('#voting input').last().fill('ROM');
      await g.click('#send');
      await h.waitForFunction(() => active().votes.size === 1);
      await h.click('#lock');
      await h.click('#show');
      await h.click('#finish');
      const data = await h.evaluate(() => JSON.stringify(report()) + ' ' + csvData(report()));
      for (const t of ['FORM_PRIVATE', 'NURPRIVAT', 'ROM', 'Neue Version', 'Zurückgehalten'])
        assert(!data.includes(t), t);
      console.log('PASS legacy draft + data minimization');
      assert.deepEqual(errors, []);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
