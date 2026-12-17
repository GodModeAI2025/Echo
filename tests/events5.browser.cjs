// Run with the same Playwright installation as browser.cjs. No external traffic or real accounts.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const key = () => require('node:crypto').randomBytes(20).toString('hex');
(async () => {
  const { echoServer } = await import('../server/server.mjs');
  const users = { owner: key(), editor: key(), backup: key() };
  const server = echoServer({ users, dbFile: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/events';
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-webgl', '--disable-background-networking']
  });
  const errors = [];
  const btn = (p, name) => p.getByRole('button', { name, exact: true });
  const click = (p, name) => btn(p, name).click();
  const field = (p, name) => p.getByLabel(name, { exact: true });
  const open = async (url, width = 1100) => {
    const context = await browser.newContext({ viewport: { width, height: 820 } });
    context.setDefaultTimeout(12000);
    context.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('dialog', (d) => d.accept());
      p.on('console', (m) => {
        if (m.type() === 'error' && !m.text().includes('401')) console.error(m.text());
      });
    });
    const page = await context.newPage();
    await page.goto(url);
    return page;
  };
  const host = async (name, url = base) => {
    const p = await open(url);
    await p.locator('#key').fill(users[name]);
    await click(p, 'Anmelden');
    return p;
  };
  const fit = async (p) =>
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const close = async (p) => click(p, 'Schließen');
  const save = async (p, name = 'Speichern') => {
    await click(p.locator('dialog'), name);
    await p.locator('dialog').waitFor({ state: 'hidden' });
  };
  let h, g, backup;
  try {
    h = await host('owner');
    await h.locator('#name').fill('Jahrestreffen');
    await click(h, 'Anlegen');
    await click(h, 'Link & QR-Code');
    assert.match(await h.locator('dialog img').getAttribute('src'), /^data:image\/gif/);
    const link = await field(h, 'Teilnahmelink').inputValue();
    await close(h);
    g = await open(link, 320);
    const ask = async (p, text) => {
      await p.locator('#question').fill(text);
      await click(p, 'Frage senden');
      await p.waitForFunction(() => document.querySelector('#question').value === '');
    };
    await ask(g, 'Neue Stellen?');
    await fit(g);
    const g2 = await open(link, 375);
    await ask(g2, 'Wie viele neue Stellen?');
    await h.waitForFunction(() => document.querySelectorAll('article').length === 2);
    await click(h, 'Seite auswählen');
    await click(h, '2 gemeinsam bearbeiten');
    await save(h, 'Auswahl bestätigen');
    await g.waitForFunction(() => document.querySelectorAll('article').length === 2);
    await click(g.locator('article').first(), 'Unterstützen');
    await btn(g, 'Stimme zurücknehmen').waitFor();
    await click(h.locator('article').first(), 'Vergleichen');
    await save(h, 'Gleiche Frage · zusammenführen');
    const pageUrl = h.url();
    await h.reload();
    await h.locator('#key').fill(users.owner);
    await click(h, 'Anmelden');
    await h.getByText('2 Originale').waitFor();
    await h.getByText('1 Stimme', { exact: true }).waitFor();
    await click(h, 'Originale & privat antworten');
    await h.locator('dialog textarea').fill('Bitte am Empfang melden.');
    await save(h, 'Private Antwort speichern');
    await g.locator('#mine summary').click();
    await g.getByText(/Bitte am Empfang/).waitFor();
    await click(h, 'Antwort & Status');
    await field(h, 'Öffentliche Antwort').fill('Wir berichten im März.');
    await field(h, 'Intern · zuständige Stelle').fill('Leitung A');
    await field(h, 'Intern · Termin').fill('2027-01-02');
    await field(h, 'Interne Notiz').fill('nicht veröffentlichen');
    await field(h, 'Öffentlicher Status').selectOption('clarify');
    await save(h);
    await click(h, 'Hervorheben');
    await h
      .locator('#spot')
      .getByText(/Neue Stellen/)
      .waitFor();
    const [stage] = await Promise.all([h.waitForEvent('popup'), click(h, 'Bühne öffnen')]);
    await stage
      .locator('#spot')
      .getByText(/Neue Stellen/)
      .waitFor();
    const displayed = await stage.locator('body').textContent();
    assert.doesNotMatch(displayed, /Leitung A|nicht veröffentlichen|Bitte am Empfang/);
    await click(h, 'Nachfrage starten');
    await h.locator('dialog textarea').first().fill('Mehr Informationen?');
    await save(h, 'Nachfrage veröffentlichen');
    await click(g, 'Ja');
    await g.getByText('1 · 100 %', { exact: true }).waitFor();
    await fit(g);
    await click(h, 'Nachfrage beenden');
    await btn(h, 'Nachfrage beenden').waitFor({ state: 'hidden' });
    await click(h, 'Trennen');
    await h.waitForFunction(() => document.querySelectorAll('article').length === 2);
    await click(h, 'Ablauf & Räume');
    await field(h, 'Phase').selectOption('live');
    await h.locator('dialog summary').click();
    await field(h, 'Fragen ab').fill('2020-03-01T10:00');
    await field(h, 'Abstimmung bis').fill('2099-12-01T18:30');
    await save(h);
    await click(h, 'Ablauf & Räume');
    assert.equal(await field(h, 'Fragen ab').inputValue(), '2020-03-01T10:00');
    assert.equal(await field(h, 'Abstimmung bis').inputValue(), '2099-12-01T18:30');
    await field(h, 'Neuer Raum').fill('Entwicklung');
    await save(h, 'Raum anlegen');
    await h
      .locator('#phase')
      .getByText(/Entwicklung/)
      .waitFor();
    await h.locator('#room').selectOption('main');
    await click(h, 'Team & Aufbewahrung');
    await field(h, 'Teamkonto').fill('backup');
    await field(h, 'Rolle').selectOption('presenter');
    await save(h, 'Zugriff erteilen oder aktualisieren');
    backup = await host('backup', pageUrl);
    await click(backup, 'Leitung übernehmen');
    await btn(backup, 'Ablauf & Räume').waitFor();
    await btn(h, 'Leitung übernehmen').waitFor();
    await click(backup, 'Ablauf & Räume');
    await field(backup, 'Phase').selectOption('archive');
    await save(backup);
    await backup
      .locator('#phase')
      .getByText(/Antwortarchiv/)
      .waitFor();
    await g.locator('#ask').waitFor({ state: 'hidden', timeout: 15000 });
    await g.locator('#filter').selectOption('all');
    await g.getByText('Wir berichten im März.', { exact: true }).first().waitFor();
    await fit(g);
    await click(h, 'Bericht');
    const [download] = await Promise.all([h.waitForEvent('download'), click(h, 'Als JSON')]);
    const file = await download.path();
    assert.doesNotMatch(
      require('node:fs').readFileSync(file, 'utf-8'),
      /Leitung A|nicht veröffentlichen|Bitte am Empfang/
    );
    await close(h);
    await click(h, 'Übersicht');
    await h.locator('#name').fill('Geschlossene Runde');
    await h.locator('#access').selectOption('restricted');
    await click(h, 'Anlegen');
    await click(h, 'Einladungen');
    await click(h, 'Einladungen erzeugen');
    const privateLink = await h.locator('dialog input[type=text]').inputValue();
    assert.match(privateLink, /ticket=/);
    const priv = await open(privateLink);
    await ask(priv, 'Eingeladene Frage');
    await close(h);
    await h.setViewportSize({ width: 320, height: 775 });
    await fit(h);
    await click(h, 'Team & Aufbewahrung');
    await fit(h);
    await close(h);
    await click(h, 'Abmelden');
    await h.locator('#key').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'PASS event console, QR participation, tickets, bulk, private routing, merge/reload/split, stage, polling, transfer, archive and export.'
    );
  } catch (e) {
    for (const p of [h, g, backup]) if (p) console.log((await p.locator('body').innerText()).slice(0, 1200));
    console.error(errors);
    throw e;
  } finally {
    await browser.close();
    await new Promise((r) => server.close(r));
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
