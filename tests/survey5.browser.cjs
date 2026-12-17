const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
(async () => {
  const { echoServer } = await import('../server/server.mjs');
  const key = crypto.randomBytes(24).toString('hex');
  const server = echoServer({ users: { owner: key }, dbFile: ':memory:' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-webgl', '--disable-background-networking']
  });
  try {
    const errors = [];
    const c = await browser.newContext({ reducedMotion: 'reduce' });
    c.setDefaultTimeout(7500);
    await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    c.on('page', (p) => {
      p.on('pageerror', (err) => {
        errors.push(err.message);
        console.error(err.message);
      });
      p.on('dialog', (d) => d.accept().catch(() => {}));
    });
    const h = await c.newPage();
    await h.goto(base);
    await h.waitForSelector('#allFormats');
    await h.click('#extras');
    await h.click('#newPath');
    await h.locator('.pathNode5').nth(1).click();
    await h.locator('.fields details[open] [aria-label="Bedingungen kombinieren"]').selectOption('and');
    const active = h.locator('.fields details[open]');
    await active.getByLabel('Vergleich', { exact: true }).nth(1).selectOption('gt');
    await active.getByLabel('Vergleichswert', { exact: true }).nth(1).fill('0');
    await active.getByText('Rückfrage ergänzen', { exact: true }).click();
    assert.equal(await h.locator('.pathNode5').count(), 5);
    await h.getByText('Englische Fassung anbieten').click();
    await h.locator('.pathNode5').first().click();
    await h.locator('.fields details[open] summary').filter({ hasText: 'Englische Texte' }).first().click();
    await h.locator('.fields details[open]').getByLabel('Titel · EN').first().fill('How satisfied are you?');
    for (const width of [320, 375, 768, 1280]) {
      await h.setViewportSize({ width, height: 810 });
      assert(await h.evaluate(() => $('editBody').scrollWidth <= $('editBody').clientWidth));
    }
    await h.getByText('Pfad testen', { exact: true }).click();
    const flow = h.locator('#tryout .flow4');
    await flow.getByLabel('Sprache / Language').selectOption('en');
    await flow.getByText('How satisfied are you?', { exact: false }).waitFor();
    await flow.locator('.rates button').first().click();
    await flow.locator('.next4').click();
    await flow.locator('input').fill('Test');
    await flow.locator('.next4').click();
    await flow.getByText('You wrote “Test”. Could you give an example?', { exact: true }).waitFor();
    await flow.locator('.next4').click();
    await h.getByText('Antwort testen', { exact: true }).click();
    await h.getByText('Getesteter Pfad · 1 → 2 → 5').waitFor();
    await h.click('#tryout .dismiss');
    await h.click('#editor .dismiss');
    const { url, practice } = await h.evaluate(
      async ({ key, base }) => {
        bearer = key;
        const { id: space } = await api3('create', { title: 'Proben' });
        const { id } = await api3('publish', {
          space,
          title: 'Probe',
          slides: [make('form'), feedbackPlan(), make('nps')]
        });
        await api3('surveyPolicy', { space, id, deadline: 0, quota: 0, partial: true, note: '' });
        const { id: exercise } = await api3('publish', {
          space,
          title: 'Wissen',
          slides: [make('quiz')],
          graded: true,
          tickets: 1,
          attempts: 2
        });
        const { codes } = await api3('tickets', { space, id: exercise });
        return {
          url: base + '#survey=' + id,
          practice: base + '#survey=' + exercise + '&ticket=' + codes[0]
        };
      },
      { key, base }
    );
    await h.click('#roomsSetup');
    await h.click('#teamStart');
    await h.fill('#adminCode', key);
    await h.click('#login3');
    const training = h.locator('#sharedList article').filter({ hasText: 'Wissen' });
    const [download] = await Promise.all([
      h.waitForEvent('download'),
      training.getByText('Persönliche Links laden').click()
    ]);
    assert.equal(
      require('node:fs')
        .readFileSync(await download.path(), 'utf8')
        .trim(),
      practice
    );
    const feedback = h.locator('#sharedList article').filter({ hasText: 'Probe' });
    await feedback.getByText('Frist, Kontingent & Zwischenstand').click();
    await feedback.getByLabel('Maximale Abschlüsse', { exact: false }).fill('1');
    await feedback.getByLabel('Hinweis bei Erreichen', { exact: false }).fill('Alle Plätze vergeben.');
    await feedback.getByText('Grenzen speichern').click();
    await feedback.getByText('Maximal 1 Abschlüsse', { exact: false }).waitFor();
    const p = await c.newPage();
    await p.setViewportSize({ width: 320, height: 780 });
    await p.goto(url);
    const portal = p.locator('#portalBody');
    await portal.getByText('Später fortsetzen', { exact: false }).click();
    const first = portal.locator('input').first();
    await first.fill('Erster');
    await portal.getByText('Entwurf lokal speichern', { exact: true }).click();
    await first.fill('Zweiter');
    await portal.getByText('Entwurf lokal speichern', { exact: true }).click();
    await first.fill('Dritter');
    await portal.getByText('Entwurf fortsetzen', { exact: true }).click();
    assert.equal(await first.inputValue(), 'Zweiter');
    await portal.locator('.flow4 .rates button').first().click();
    await portal.locator('.next4').click();
    await portal.locator('.flow4 input').fill('Entwurf A');
    await portal.getByText('Entwurf lokal speichern', { exact: true }).click();
    await p.reload();
    await portal.getByText('Entwurf fortsetzen', { exact: true }).click();
    assert.equal(await first.inputValue(), 'Zweiter');
    const text = portal.locator('.flow4 input');
    assert.equal(await text.inputValue(), 'Entwurf A');
    await portal.locator('input[type=email]').fill('probe@example.test');
    await portal.getByText('Zwischenstand ausdrücklich einreichen').click();
    await portal.getByText('Zwischenstand übermittelt.', { exact: false }).waitFor();
    await portal.locator('.next4').click();
    await portal.locator('.rates button').last().click();
    await portal.getByText('Verbindlich absenden', { exact: true }).click();
    await portal.locator('.end4').waitFor();
    assert(await p.evaluate(() => !Object.keys(localStorage).some((x) => x.startsWith('echo5-draft-'))));
    await p.reload();
    await p.getByText('Alle Plätze vergeben.').waitFor();
    await p.goto('about:blank');
    await p.goto(practice);
    await portal.locator('.answers button').nth(1).click();
    await portal.getByText('Verbindlich absenden', { exact: true }).click();
    await portal.getByText('Nächster Versuch', { exact: true }).click();
    await portal.locator('.answers button').nth(1).click();
    await portal.getByText('Verbindlich absenden', { exact: true }).click();
    await portal.getByText('Lösung ·', { exact: false }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'PASS editor, English path, mobile drafts, partial submission and graded quiz with invitation'
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
