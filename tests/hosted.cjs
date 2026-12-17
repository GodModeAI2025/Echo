const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
(async () => {
  const { echoServer } = await import('../server/server.mjs');
  const key = crypto.randomBytes(24).toString('hex');
  const sent = [];
  const s = echoServer({
    model: 'test-fixture',
    hookUser: 'owner',
    hookSecret: key,
    hook: 'https://example.test/receipt',
    transport: async (_, init) => {
      sent.push(init.body);
      return { ok: true };
    },
    users: { owner: key },
    dbFile: ':memory:'
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + s.address().port + '/';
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
      p.on('dialog', (d) => {
        d.accept(d.type() === 'prompt' ? 'Campus' : undefined).catch(console.error);
      });
    });
    await c.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (url) => (window.copied = url) }
      })
    );
    const importer = await c.newPage();
    await importer.goto(base);
    await importer.click('#roomsSetup');
    await importer.click('#teamStart');
    await importer.fill('#adminCode', key);
    await importer.click('#login3');
    await importer.waitForSelector('#newSpace');
    await importer.keyboard.press('Escape');
    await importer.click('#extras');
    const source = await c.newPage();
    await source.setContent(
      Array.from(
        { length: 10 },
        (_, i) =>
          '<section style="break-after:page"><h1>Frage ' +
          (i + 1) +
          '</h1><p>A) Test</p><p>B) Gruppe</p></section>'
      ).join('')
    );
    const pdf = await source.pdf();
    await source.close();
    await importer.setInputFiles('#docFile', {
      name: 'Dokument.pdf',
      mimeType: 'application/pdf',
      buffer: pdf
    });
    await importer.waitForFunction(
      () => $('docList').childElementCount === 10 || $('fileStatus').textContent.includes('fehlgeschlagen')
    );
    console.log('PDF', await importer.textContent('#fileStatus'));
    assert.equal(await importer.locator('#docList article').count(), 10);
    const prompts = [];
    await importer.route('**/api/echo', async (r) => {
      const body = r.request().postDataJSON();
      if (body.op !== 'ai') return r.continue();
      prompts.push(body.text);
      return r.fulfill({
        json: {
          items: [{ title: 'Mit wem testen?', opts: ['Test', 'Gruppe', 'Firma', 'Verein'], correct: 1 }]
        }
      });
    });
    const first = importer.locator('#docList article input[type=checkbox]').first();
    await first.uncheck();
    await importer.click('#source5');
    await importer.fill('#goal5', 'Gruppenauswahl');
    assert.equal(prompts.length, 0);
    await importer.click('#makeQuiz');
    await importer.locator('#quizOptions article').waitFor();
    assert.equal(prompts.length, 1);
    assert(!prompts[0].includes('Seite 1 ·'));
    assert(prompts[0].includes('Seite 2 ·') && prompts[0].includes('Gruppenauswahl'));
    assert.equal(await importer.evaluate(() => plan.some((q) => q.question === 'Mit wem testen?')), false);
    await importer.locator('#quizOptions button').first().click();
    await importer.click('#apply');
    assert.match(await importer.evaluate(() => notes5.get(plan.at(-1))), /Seiten 2, 3/);
    await first.check();
    await importer.click('#takePages');
    assert.equal(await importer.evaluate(() => plan.filter((x) => x.slide?.kind === 'image').length), 10);
    await importer.click('#extras');
    const zip = await importer.evaluate(async () =>
      Array.from(
        new Uint8Array(
          await new Blob(
            zipFiles({
              'ppt/presentation.xml': '<root xmlns:r="rels"><sldId r:id="rId3"/><sldId r:id="rId1"/></root>',
              'ppt/_rels/presentation.xml.rels':
                '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId3" Target="slides/slide3.xml"/></Relationships>',
              'ppt/slides/slide1.xml': '<root><p><t>Abschluss</t></p></root>',
              'ppt/slides/slide3.xml':
                '<root><p><t>Welche Stadt liegt in Italien?</t></p><p><t>A) Paris</t></p><p><t>* B) Rom</t></p></root>'
            })
          ).arrayBuffer()
        )
      )
    );
    await importer.setInputFiles('#docFile', {
      name: 'Test.pptx',
      mimeType: 'application/zip',
      buffer: Buffer.from(zip)
    });
    await importer.locator('#docList select').first().selectOption('quiz');
    await importer.click('#takePages');
    assert.deepEqual(
      await importer.evaluate(() => [
        plan.at(-2).slide.correct,
        plan.at(-2).slide.opts,
        plan.at(-1).question
      ]),
      [[1], ['Paris', 'Rom'], 'Abschluss']
    );
    console.log('PASS PDF and PPTX import, custom order, answer key and non-destructive append');
    await importer.close();
    const h = await c.newPage();
    await h.goto(base);
    await h.click('#allFormats');
    await h.click('[data-kind=open]');
    await h.click('#apply');
    await h.click('#roomsSetup');
    await h.click('#teamStart');
    await h.fill('#adminCode', key);
    await h.click('#login3');
    await h.click('#newSpace');
    await h.fill('#planTitle', 'Rückblick');
    await h.click('#publish3');
    await h.locator('#sharedList').getByText('Gemeinsam bearbeiten', { exact: true }).click();
    const team = h.locator('#contextBody5');
    await team.getByText('Folie bearbeiten', { exact: true }).first().click();
    await h.fill('#editBody .titleInput', 'Wie war der Tag heute?');
    await h.click('#apply');
    await team.getByText('Im Team gespeichert.', { exact: true }).waitFor();
    await team.locator('h3').filter({ hasText: 'Wie war der Tag heute?' }).waitFor();
    await team.getByText('Kommentieren', { exact: true }).first().click();
    await team.locator('article p').filter({ hasText: 'Campus' }).waitFor();
    await h.click('#context5 .dismiss');
    console.log('PASS team editing, revision and comment');
    await h.getByText('Als Umfrage öffnen', { exact: true }).click();
    await h.locator('#sharedList').getByText('Link kopieren', { exact: true }).click();
    const link = await h.evaluate(() => window.copied);
    assert(link.startsWith(base + '#survey='));
    await h.close(); // collection must work without the planning tab
    const g = await c.newPage();
    await g.goto(link);
    await g.locator('.rates button').last().click();
    await g.locator('#portalBody textarea').fill('Was ist der nächste Schritt?');
    await g.click('#portalBody .primary');
    await g.getByText('Vielen Dank!', { exact: false }).waitFor();
    await g.close();
    const p = await c.newPage();
    await p.goto(base);
    await p.click('#roomsSetup');
    await p.click('#teamStart');
    await p.fill('#adminCode', key);
    await p.click('#login3');
    await p.locator('#sharedList').getByText('Ergebnisse', { exact: true }).click();
    await p.getByText('Fragen in den Posteingang übernehmen').click();
    assert.equal(await p.evaluate(() => posts.size), 1);
    await p.locator('#sharedList').getByText('Schließen', { exact: true }).click();
    await p.getByText('Wieder öffnen', { exact: true }).waitFor();
    const closed = await c.newPage();
    await closed.goto(link);
    await closed.locator('#portalNote').filter({ hasText: 'nicht verfügbar' }).waitFor();
    const flowHost = await c.newPage();
    await flowHost.goto(base);
    await flowHost.click('#extras');
    await flowHost.click('#newPath');
    await flowHost.waitForSelector('#editor[open]');
    await flowHost.click('#apply');
    await flowHost.click('#roomsSetup');
    await flowHost.click('#teamStart');
    await flowHost.fill('#adminCode', key);
    await flowHost.click('#login3');
    await flowHost.getByRole('button', { name: 'Wieder öffnen', exact: true }).waitFor();
    await flowHost.fill('#planTitle', 'Pfade');
    await flowHost.click('#publish3');
    const row = flowHost
      .locator('#sharedList article')
      .filter({ hasText: 'Pfade' })
      .filter({ hasText: 'Gemeinsamer Plan' });
    await row.getByText('Als Umfrage öffnen', { exact: true }).click();
    const live = flowHost
      .locator('#sharedList article')
      .filter({ hasText: 'Pfade' })
      .filter({ hasText: 'Abgaben' });
    await live.getByText('Link kopieren', { exact: true }).click();
    const link4 = await flowHost.evaluate(() => window.copied);
    const phone = await c.newPage();
    await phone.setViewportSize({ width: 320, height: 740 });
    await phone.goto(link4);
    await phone.locator('#portalBody .rates').first().locator('button').last().click();
    await phone.locator('.flow4 .rates button').first().click();
    await phone.click('.next4');
    await phone.locator('.flow4 input').fill('alter Entwurf');
    await phone.getByRole('button', { name: 'Zurück', exact: true }).click();
    await phone.locator('.flow4 .rates button').last().click();
    await phone.click('.next4');
    assert.equal(await phone.inputValue('.flow4 input'), '');
    await phone.locator('.flow4 input').fill('Was gut läuft');
    await phone.click('.next4');
    await phone.getByRole('button', { name: 'Verbindlich absenden' }).click();
    await phone.locator('.end4').filter({ hasText: 'Beispiel' }).waitFor();
    assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await live.getByText('Ergebnisse', { exact: true }).click();
    await live.locator('.studyResult summary').click();
    await live.locator('table.table4').waitFor();
    assert(!String(await live.textContent('.studyResult')).includes('alter Entwurf'));
    await live.getByText('Webhook beim Schließen', { exact: true }).click();
    await live.getByText('Webhook deaktivieren', { exact: true }).waitFor();
    await live.getByText('Schließen', { exact: true }).click();
    await flowHost.waitForFunction(() => $('spaceStatus').textContent === 'Zugestellt');
    assert.equal(sent.length, 1);
    assert.equal(JSON.parse(sent[0]).submissions, 1);
    assert(!sent[0].includes('Was gut läuft'));
    console.log('PASS hosted flow editing, path change, mobile finish, funnel and opt-in count delivery');

    assert.deepEqual(errors, []);
    console.log('PASS server-backed survey without host tab, results, advance questions, closure');
  } finally {
    await browser.close();
    s.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
