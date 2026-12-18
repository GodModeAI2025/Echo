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
    c.setDefaultTimeout(22000);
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

    const generated = await h.evaluate(async () => {
      const p = document.createElement('canvas');
      p.width = 320;
      p.height = 240;
      const ctx = p.getContext('2d');
      ctx.fillStyle = '#feea88';
      ctx.fillRect(0, 0, 320, 240);
      const jpeg = p.toDataURL('image/jpeg');
      const stream = p.captureStream(12),
        movie = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
      const data = [];
      movie.ondataavailable = (e) => data.push(e.data);
      const ready = new Promise((resolve) => {
        movie.onstop = () => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(new Blob(data, { type: 'video/webm' }));
        };
      });
      movie.start();
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = '#20777a';
        ctx.fillRect(10 * i, 60, 8, 90);
        await new Promise((resolve) => setTimeout(resolve, 85));
      }
      movie.stop();
      const clip = await ready;
      stream.getTracks().forEach((t) => t.stop());
      return [jpeg, clip];
    });
    const data = (name, mimeType, source) => ({
      name,
      mimeType,
      buffer: Buffer.from(source.split(',')[1], 'base64')
    });
    // Two seconds of silence.
    const wav = Buffer.alloc(44 + 16000, 128);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(16000, 40);
    for (const mode of ['pin', 'riddle', 'overlay', 'audio', 'video', 'escape', 'treasure', 'podium']) {
      console.log('Editor', mode);
      await h.click('#allFormats');
      await h.click(mode === 'podium' ? '[data-kind=podium]' : '[data-play=' + mode + ']');
      if (['pin', 'riddle', 'overlay'].includes(mode)) {
        await h.setInputFiles('#editBody input[type=file]', data('image.jpg', 'image/jpeg', generated[0]));
        await h.waitForSelector('#editBody img');
        if (mode === 'pin') {
          await h.click('#apply');
          assert.match(await h.textContent('#editError'), /Ziel/);
          await h.click('#editBody .pinBox');
          const aim = h.locator('#editBody .pinBox');
          await aim.press('ArrowRight');
          await aim.press('ArrowRight');
          assert.equal(await aim.locator('.target').evaluate((e) => e.style.left), '52%');
          const timer = h.getByLabel('Zeit in Sekunden · 0 ohne Zeitlimit');
          const bonus = h.getByLabel('Zeitbonus bei Zeitlimit', { exact: false });
          await bonus.check();
          await timer.fill('0');
          assert((await bonus.isDisabled()) && !(await bonus.isChecked()));
          await timer.fill('30');
          assert(await bonus.isEnabled());
        }
        if (mode === 'riddle') {
          await h.locator('#editBody textarea').first().fill('Test');
          await h.locator('#editBody textarea').last().fill('Tipp 1\nTipp 2\nTipp 3');
          await h
            .locator('#editBody label')
            .filter({ hasText: 'Bildbeschreibung' })
            .locator('input')
            .fill('Geheimes Bild');
        }
      }
      if (mode === 'audio' || mode === 'video') {
        await h
          .locator('#editBody input[type=file][aria-label]')
          .setInputFiles(
            mode === 'audio'
              ? { name: 'clip.wav', mimeType: 'audio/wav', buffer: wav }
              : data('clip.webm', 'video/webm', generated[1])
          );
        await h.waitForSelector('#editBody .playNote5');
        await h.getByLabel('Quizpause (Sekunden)').fill('0.8');
      }
      for (const width of [320, 375, 768, 1250]) {
        await h.setViewportSize({ width, height: 885 });
        assert(
          await h.evaluate(() => $('editBody').scrollWidth <= $('editBody').clientWidth),
          'overflow ' + mode + ' ' + width
        );
      }
      await h.click('#preview');
      await h.waitForSelector('#tryout[open]');
      await h.click('#tryout .dismiss');
      await h.click('#apply');
      await h.locator('#editor').waitFor({ state: 'hidden' });
    }
    await h.getByRole('button', { name: 'Frage 1 löschen', exact: true }).click();
    await h.selectOption('#teamNumber5', '2');
    await h.click('#savePlan');
    await h.locator('#draftInfo').filter({ hasText: 'gespeichert' }).waitFor();
    await h.reload();
    await h.click('#loadPlan');
    await h.locator('#draftInfo').filter({ hasText: 'geladen' }).waitFor();
    assert.equal(await h.inputValue('#teamNumber5'), '2');
    await h.click('#go');
    await h.waitForSelector('#qr svg');
    await h.click('#copy');
    const url = await h.evaluate(() => window.copied);
    await h.locator('#state').filter({ hasText: 'Bereit zum Beitritt' }).waitFor();
    const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
    await stage.waitForFunction(() => typeof lastScreen !== 'undefined' && !!lastScreen);
    const g = await c.newPage(),
      other = await c.newPage();
    await g.setViewportSize({ width: 320, height: 820 });
    for (const p of [g, other]) {
      await p.goto(url);
      await p.waitForFunction(() => online && guestInfo.waiting && guestInfo.team5);
    }
    assert.notEqual(await g.evaluate(() => guestInfo.team5), await other.evaluate(() => guestInfo.team5));
    const send = async (p) => {
      await p.click('#send');
      await p.waitForFunction(() => confirmed !== null && !pending);
    };
    const closeQuiz = async () => {
      await h.click('#lock');
      await h.click('#show');
      await g.waitForFunction(() => guestInfo.locked && guestInfo.feedback);
      assert.match(await g.textContent('#result'), /Richtig!/);
    };
    await h.click('#lock');
    await g.waitForSelector('#voting .pinBox');
    assert(await g.evaluate(() => !('target' in guestQ.slide)));
    await g.click('#voting .pinBox');
    await send(g);
    assert(await g.isDisabled('#send'));
    await g.evaluate(() => send(channel, { type: 'vote', round, value: [0, 0] }));
    await g.waitForFunction(() => guestInfo.refused);
    assert.equal(await g.locator('#voting .target').count(), 0);
    await closeQuiz();
    await g.waitForSelector('#voting .target');
    assert.equal(await g.evaluate(() => guestInfo.roundPoints5), 1);
    await other.waitForFunction(() => guestInfo.feedback);
    assert.equal(await other.evaluate(() => guestInfo.roundPoints5), 0);
    await h.click('#leaders');
    assert(await h.isHidden('#slideTools'));
    assert.match(await h.textContent('#resultArea'), /Team Nord/);
    assert.match(await stage.textContent('#resultArea'), /Team Süd/);
    await h.click('#start');
    await h.waitForFunction(() => active().tileStep5 === 1);
    await h.click('#lock');
    await g.waitForSelector('#voting .tileImage5 img');
    await h.click('#reports');
    await h.locator('#tables .reportItem').filter({ hasText: 'nicht aufgelöst' }).waitFor();
    assert(!(await h.textContent('#tables')).includes('Geheimes Bild'));
    await h.click('#present');
    const first = await g.evaluate(() => guestQ.slide);
    assert(first.clue5 === 'Tipp 1' && !JSON.stringify(first).includes('Geheimes Bild'));
    assert.notEqual(first.image, await h.evaluate(() => active().q.slide.image));
    assert(!(await stage.evaluate(() => JSON.stringify(lastScreen).includes('Tipp 2'))));
    await g.locator('#voting input').last().fill('Test');
    await h.click('#uncover5');
    await g.waitForFunction(() => guestQ.slide.tileStep5 === 2);
    assert.equal(await g.locator('#voting input').last().inputValue(), 'Test');
    await send(g);
    await closeQuiz();
    assert.equal(await g.evaluate(() => guestInfo.tileScore5), 8);
    assert.equal(await g.evaluate(() => guestQ.slide.alt), 'Geheimes Bild');
    console.log('PASS pin, team scores, protected mosaic and scoring');
    await h.click('#start');
    await g.waitForSelector('#voting canvas');
    const cv = g.locator('#voting canvas');
    await g.waitForFunction(() => $('voting').querySelector('canvas').width === 320);
    const undo = g.getByRole('button', { name: 'Letzter Strich zurück' });
    const clearDrawing = g.getByRole('button', { name: 'Leeren', exact: true });
    assert((await undo.isDisabled()) && (await clearDrawing.isDisabled()));
    await cv.click();
    await undo.click();
    assert((await undo.isDisabled()) && (await g.isDisabled('#send')));
    await cv.click();
    await clearDrawing.click();
    assert((await clearDrawing.isDisabled()) && (await g.isDisabled('#send')));
    await cv.click();
    await send(g);
    await h.click('#review');
    await h.click('#toReview .primary');
    await h.click('#modClose');
    await stage.waitForFunction(() => lastScreen.info.detail.drawings.length === 1);
    await stage.waitForSelector('#resultArea canvas.composite5');
    await h.selectOption('#layout', 'gallery');
    await stage.waitForSelector('.sketches4 canvas.composite5');
    assert(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('PASS approved annotation, layers and gallery');
    for (const mode of ['audio', 'video']) {
      await h.click('#start');
      await g.waitForFunction(() => guestInfo.waiting);
      await h.click('#playMedia5 button');
      if (mode === 'video') await stage.waitForSelector('#playMedia5 video');
      if (mode === 'audio') {
        // Audio clocks can stall in headless CI without an output device. Seek across
        // the cue via the real player and let its native timeupdate trigger the quiz.
        await h.waitForFunction(
          () => !active().waiting || $('playMedia5').querySelector('audio')?.readyState >= 2
        );
        await h.evaluate(() => {
          const audio = $('playMedia5').querySelector('audio');
          if (audio) audio.currentTime = 1.05;
        });
      }
      await g.waitForFunction(() => guestQ.slide?.play5 === 'audio' || guestQ.slide?.play5 === 'video');
      assert.equal(await g.evaluate(() => guestQ.slide.play5), mode);
      assert(!(await g.evaluate(() => 'media5' in guestQ.slide)));
      await g.locator('#voting .answers button').first().click();
      await send(g);
      await closeQuiz();
      console.log('PASS timed quiz', mode);
    }
    await h.click('#start');
    await h.click('#lock');
    await g.waitForSelector('#voting .questTrack5');
    assert(!(await g.evaluate(() => JSON.stringify(guestInfo).includes('Verdopple'))));
    await g.evaluate(() => send(channel, { type: 'vote', round, value: ['947', '18', '9'] }));
    await g.waitForFunction(() => guestInfo.refused);
    assert.equal(await h.evaluate(() => active().votes.size), 0);
    const solve = async (page, answer, n) => {
      await page.locator('#voting input').last().fill(answer);
      await page.getByRole('button', { name: 'Schloss öffnen' }).click();
      await page.waitForFunction((n) => guestInfo.game5?.revision === n, n);
    };
    await solve(g, 'xxx', 1);
    assert.match(await g.textContent('#voting'), /Beginne mit der 9/);
    await solve(g, '947', 2);
    await solve(other, '947', 1);
    assert.match(await g.textContent('#voting'), /Verdopple/);
    await g.reload();
    await g.waitForFunction(() => online && guestInfo.game5?.revision === 2);
    await solve(g, '18', 3);
    await solve(g, 'neun', 4);
    await closeQuiz();
    await other.waitForFunction(() => guestInfo.roundPoints5 === 1 && guestInfo.game5.closed);
    assert.match(await other.textContent('#voting'), /Runde beendet · 1 von 3 Punkten/);
    assert.equal(await other.locator('#voting button').count(), 0);
    assert.equal(await h.evaluate(() => questStats5(active()).finished), 1);
    assert.equal(await h.evaluate(() => [...active().scores.values()].reduce((a, b) => a + b)), 4);
    console.log('PASS escape sequence, skip protection, replay, partial score');
    await h.click('#start');
    await h.click('#lock');
    await g.waitForFunction(() => guestQ.slide?.play5 === 'treasure');
    const chest = async (i, name, revision) => {
      await g
        .locator('#voting summary')
        .filter({ hasText: 'Insel ' + i })
        .click();
      await g.locator('#voting .chestChoices5 button').filter({ hasText: name }).click();
      await g.waitForFunction((n) => guestInfo.game5?.revision === n, revision);
    };
    await chest(3, 'Atlantik', 1);
    await chest(1, 'Osten', 2);
    await chest(2, 'Fünf', 3);
    await closeQuiz();
    console.log('PASS treasure in arbitrary order');

    await h.click('#start');
    await g.waitForSelector('#voting .podium');
    assert.match(await g.textContent('#voting'), /Team Nord/);
    await h.selectOption('#layout', 'list');
    await g.waitForSelector('#voting .barList');
    await stage.waitForSelector('#resultArea .barList');
    await h.selectOption('#layout', 'podium');
    await g.waitForSelector('#voting .podium');
    assert.deepEqual(
      await h.evaluate(() => {
        const el = document.createElement('div');
        paint(el, make('podium'), { rows: [5, 5, 1, 1].map((value, i) => ({ label: 'T' + i, value })) }, 0);
        return [...el.querySelectorAll('.podium b, .barRow .key span')].map((e) => e.textContent);
      }),
      ['1. T0', '1. T1', '3. T2', '3. T3']
    );
    const out = await h.evaluate(() => ({ json: report(), csv: csvData(report()) }));
    assert.equal(out.json.teamwertung[0].durchschnitt, 17);
    assert.equal(out.json.teamwertung[1].durchschnitt, 1);
    assert.match(out.csv, /Teamwertung/);
    assert(!JSON.stringify(out).includes('data:audio'));
    assert(!JSON.stringify(out).includes('data:video'));
    await h.click('#finish');
    await g.waitForSelector('#receipt5');
    await other.waitForFunction(() => sessionEnded);
    assert(!(await other.isVisible('#receipt5')));
    await g.getByLabel('Dein Name auf der Urkunde (optional)').fill('Robin');
    assert.match(await g.textContent('#receipt5'), /Robin/);
    assert(!(await h.evaluate(() => JSON.stringify(report()).includes('Robin'))));
    assert.deepEqual(errors, []);
    console.log('PASS podium, aggregate team report and media privacy');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
