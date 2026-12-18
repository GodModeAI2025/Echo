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
  const fit = async (p) => {
    const overflow = await p.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('dialog[open],dialog[open] form')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.tagName, el.scrollWidth, el.clientWidth])
    );
    assert.deepEqual(overflow, []);
  };
  const close = async (p) => click(p, 'Schließen');
  const switchTo = async (p, language) => {
    const area = (await p.locator('dialog').isVisible()) ? 'dialog' : 'header';
    await click(p.locator(area), language === 'en' ? 'English' : 'Deutsch');
    assert.equal(await p.locator('html').getAttribute('lang'), language);
    assert.equal(await p.evaluate(() => sessionStorage.getItem('echo-ui-lang')), language);
    await fit(p);
  };
  const save = async (p, name = 'Speichern') => {
    await click(p.locator('dialog'), name);
    await p.locator('dialog').waitFor({ state: 'hidden' });
  };
  let h, g, backup;
  try {
    h = await open(base, 320);
    await h.locator('#key').fill(users.owner);
    await switchTo(h, 'en');
    assert.equal(await field(h, 'Personal team key').inputValue(), users.owner);
    assert.equal(await h.title(), 'Echo 5 · Events');
    assert.equal(
      await h.getByRole('link', { name: 'Echo privacy notice' }).getAttribute('href'),
      '../#datenschutz'
    );
    assert.equal(
      await h.getByRole('link', { name: 'Project legal notice' }).getAttribute('href'),
      'https://godmodeai2025.github.io/MarkZimmermann/'
    );
    await click(h, 'Sign in');
    await h.locator('#name').fill('Veranstaltungen');
    await h.locator('#access').selectOption('restricted');
    await fit(h);
    await switchTo(h, 'de');
    assert.equal(await h.locator('#name').inputValue(), 'Veranstaltungen');
    assert.equal(await h.locator('#access').inputValue(), 'restricted');
    await h.locator('#access').selectOption('open');
    await h.setViewportSize({ width: 1100, height: 820 });
    await h.locator('#name').fill('Jahrestreffen');
    await click(h, 'Anlegen');
    await click(h, 'Link & QR-Code');
    assert.match(await h.locator('dialog img').getAttribute('src'), /^data:image\/gif/);
    const link = await field(h, 'Teilnahmelink').inputValue();
    await close(h);
    g = await open(link, 320);
    await g.locator('#question').waitFor();
    await switchTo(g, 'en');
    await g.reload();
    await btn(g, 'Send question').waitFor();
    assert.equal(await g.locator('#phase').textContent(), 'Before the event · Main room');
    await switchTo(g, 'de');
    const ask = async (p, text) => {
      await p.locator('#question').fill(text);
      await click(p, 'Frage senden');
      await p.waitForFunction(() => document.querySelector('#question').value === '');
    };
    // Lose the response after SQLite has committed. Retrying must not create another submission.
    let drop = true;
    await g.route('**/api/events', async (r) => {
      if (drop && r.request().postDataJSON().op === 'ask') {
        drop = false;
        const response = await r.fetch();
        assert.equal(response.status(), 200);
        return r.abort('failed');
      }
      return r.continue();
    });
    await g.locator('#question').fill('Neue Stellen?');
    await click(g, 'Frage senden');
    await click(g, 'Erneut versuchen');
    await g.waitForFunction(() => document.querySelector('#question').value === '');
    await g.unroute('**/api/events');
    assert.equal(await g.locator('#inbox>div').count(), 1);
    await fit(g);
    const g2 = await open(link, 375);
    await ask(g2, 'Wie viele neue Stellen?');
    await fit(g2);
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
    // Keep an unsaved answer, a dropdown selection and a label-shaped name when translating the dialog.
    await field(h, 'Öffentliche Antwort').fill('Anmelden');
    await field(h, 'Intern · zuständige Stelle').fill('Übersicht');
    await field(h, 'Öffentlicher Status').selectOption('clarify');
    await switchTo(h, 'en');
    assert.equal(await field(h, 'Public answer').inputValue(), 'Anmelden');
    assert.equal(await field(h, 'Internal · assigned to').inputValue(), 'Übersicht');
    assert.equal(await field(h, 'Public status').inputValue(), 'clarify');
    await switchTo(h, 'de');
    assert.equal(await field(h, 'Öffentliche Antwort').inputValue(), 'Anmelden');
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
    await switchTo(stage, 'en');
    assert.equal(await stage.locator('#who').textContent(), 'Stage');
    // The host will publish a poll, forcing a fresh snapshot while this guest is composing.
    await g.locator('#question').fill('Frage senden');
    await g.locator('#sort').selectOption('recent');
    await switchTo(g, 'en');
    assert.equal(await field(g, 'Your question').inputValue(), 'Frage senden');
    await click(h, 'Nachfrage starten');
    await h.locator('dialog textarea').first().fill('Mehr Informationen?');
    await switchTo(h, 'en');
    assert.equal(await h.locator('dialog textarea').last().inputValue(), 'Ja\nNein\nUnsicher');
    await switchTo(h, 'de');
    await save(h, 'Nachfrage veröffentlichen');
    await g.getByText('Follow-up poll · 0 responses · open', { exact: true }).waitFor();
    await btn(g, 'Ja').waitFor();
    assert.equal(await g.locator('#sort').inputValue(), 'recent');
    assert.equal(await field(g, 'Your question').inputValue(), 'Frage senden');
    assert.equal(await g.locator('#title').textContent(), 'Jahrestreffen');
    await switchTo(g, 'de');
    assert.equal(await g.locator('#question').inputValue(), 'Frage senden');
    await g.locator('#question').clear();
    await click(g, 'Ja');
    await g.getByText('1 · 100 %', { exact: true }).waitFor();
    await fit(g);
    // Hidden questions and active polls must stay manageable without republishing them.
    await click(h, 'Zurückhalten');
    await g.locator('article').waitFor({ state: 'hidden' });
    await stage
      .locator('#spot')
      .getByText(/Neue Stellen/)
      .waitFor({ state: 'hidden' });
    await h.getByText('Nachfrage · 1 Antwort · pausiert', { exact: true }).waitFor();
    await click(h, 'Nachfrage beenden');
    await h.getByText('Nachfrage · 1 Antwort · beendet', { exact: true }).waitFor();
    await btn(h, 'Nachfrage beenden').waitFor({ state: 'hidden' });
    await click(h, 'Freigeben');
    await btn(h, 'Zurückhalten').waitFor();
    await click(h, 'Trennen');
    await h.waitForFunction(() => document.querySelectorAll('article').length === 2);
    const first = h
      .locator('article')
      .filter({ has: h.getByRole('heading', { name: 'Neue Stellen?', exact: true }) });
    const second = h
      .locator('article')
      .filter({ has: h.getByRole('heading', { name: 'Wie viele neue Stellen?', exact: true }) });
    await click(first, 'Vergleichen');
    await save(h, 'Gegenposition');
    await click(second, 'Zurückhalten');
    await click(first, 'Verbindung lösen');
    await first.getByText(/Gegenposition/).waitFor({ state: 'hidden' });
    await click(second, 'Freigeben');
    await h.locator('article').last().getByRole('button', { name: 'Zurückhalten' }).waitFor();
    await click(h, 'Ablauf & Räume');
    await field(h, 'Phase').selectOption('live');
    await h.locator('dialog summary').click();
    for (const width of [320, 375, 768, 1100]) {
      await h.setViewportSize({ width, height: 820 });
      await fit(h);
    }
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
    // Role changes also apply while a private edit dialog is open.
    await click(backup, 'Leitung zurückgeben');
    await btn(h, 'Ablauf & Räume').waitFor();
    await click(backup.locator('article').first(), 'Antwort & Status');
    await field(backup, 'Interne Notiz').fill('NUR IM DIALOG');
    await click(h, 'Team & Aufbewahrung');
    await save(h, 'Zugang entziehen');
    await backup.locator('dialog').waitFor({ state: 'hidden' });
    await backup.locator('#event').waitFor({ state: 'hidden' });
    assert.doesNotMatch(await backup.locator('body').textContent(), /Leitung A|nicht veröffentlichen/);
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
    await click(h, 'Einladungen');
    await save(h, 'Widerrufen');
    await priv.locator('#event').waitFor({ state: 'hidden' });
    assert.doesNotMatch(await priv.locator('body').textContent(), /Eingeladene Frage/);
    await h.setViewportSize({ width: 320, height: 775 });
    await fit(h);
    await click(h, 'Team & Aufbewahrung');
    await fit(h);
    await field(h, 'Tage ab jetzt · 0 hebt die Frist auf').fill('7');
    await save(h, 'Frist setzen');
    await h.getByText(/Automatische Löschung am/).waitFor();
    await click(h, 'Team & Aufbewahrung');
    await save(h, 'Veranstaltung löschen');
    await h.locator('#dashboard').waitFor();
    await h.locator('#events').getByText('Jahrestreffen').waitFor();
    assert.doesNotMatch(await h.locator('#events').textContent(), /Geschlossene Runde/);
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
