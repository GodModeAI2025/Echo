const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
(async () => {
  const { echoServer } = await import('../server/server.mjs');
  const key = crypto.randomBytes(24).toString('hex');
  const s = echoServer({ users: { owner: key }, dbFile: ':memory:' });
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
