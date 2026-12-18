const assert = require('node:assert/strict');
const localLive = require('./local-live.cjs');
localLive(async ({ c, base, errors }) => {
  const opener = async (url) => {
    const p = await c.newPage();
    await p.goto(url);
    return p;
  };
  const checks = [];
  const check = (v, description) => {
    console.log(v ? 'PASS' : 'FAIL', description);
    if (!v) checks.push(description);
  };
  const h = await opener(base);
  assert.deepEqual(
    await h.evaluate(() => {
      const card = makeCard(wrapSlide(feedbackPlan('Abschluss')), 1);
      card.votes.set('test', [3, null, null, null]);
      const skipped = unreviewed(card);
      card.votes.set('test', [3, null, 'Beispiel', null]);
      return [skipped, unreviewed(card)];
    }),
    [0, 1],
    'Ausgelassene Textfelder erzeugen keine Freigabe'
  );
  await h.click('#preflight5');
  await h.locator('#contextBody5 textarea').first().fill('Frage mit Hinweis');
  await h.click('#context5 .dismiss');
  await h.locator('.editQ').first().click();
  await h.fill('#entry', 'Deine Einschätzung?');
  await h.click('#submit');
  await h.click('#preflight5');
  check(
    (await h.locator('#contextBody5 textarea').first().inputValue()) === 'Frage mit Hinweis',
    'Notiz bleibt beim Bearbeiten'
  );
  await h.click('#context5 .dismiss');
  await h.click('#qaSetup');
  await h.fill('#access', 'zugang-123');
  await h.keyboard.press('Escape');
  await h.click('.more summary');
  await h.check('#withText');
  await h.click('#go');
  await h.waitForFunction(() => peer?.open);
  const [stage] = await Promise.all([c.waitForEvent('page'), h.click('#project')]);
  await stage.waitForFunction(() => typeof lastScreen !== 'undefined' && !!lastScreen);
  const join = await h.evaluate(() => urlWith('join=' + room));
  const a = await opener(join);
  await a.waitForSelector('#gate[open]');
  await a.keyboard.press('Escape');
  await a.click('#retryCode5');
  async function enter(page) {
    await page.fill('#code', 'zugang-123');
    await page.click('#unlock button');
    await page.waitForFunction(() => online);
  }
  await enter(a);
  await a.getByText('Unklar', { exact: true }).click();
  await h.waitForFunction(() => $('signals5').textContent.includes('Unklar 1'));
  await a.reload();
  await enter(a);
  check(
    (await a.locator('#signal5 button').nth(1).getAttribute('aria-pressed')) === 'true',
    'Rückmeldung nach Wiederverbinden korrekt markiert'
  );
  const b = await opener(join);
  await enter(b);
  await a.click('#gQA');
  await b.click('#gQA');
  await h.click('#qaTab');
  await h.click('#inviteTeam');
  const helper = await opener(await h.inputValue('#teamLink'));
  await helper.waitForFunction(() => online);
  await h.click('#teamDialog .dismiss');
  await h.check('#qaAuto');
  await a.waitForFunction(() => guestQAOptions.automatic);
  const ask = async (g, txt) => {
    await g.fill('#postText', txt);
    await g.click('#post');
    await g.waitForFunction(() => !$('postText').value);
  };
  await ask(a, 'Wann startet das Pilotprojekt?');
  await ask(a, 'Wann beginnt das Pilotprojekt?');
  await b.waitForFunction(() => guestFeed.size === 2);
  const item = (p, text, host = false) =>
    p
      .locator(host ? '#published article' : '#questionsFeed article')
      .filter({ hasText: text })
      .first();
  await item(b, 'startet').getByText('Kommentieren', { exact: true }).click();
  await b.fill('#commentBody', '   ');
  await b.click('#commentForm .primary');
  check(
    (await b.isVisible('#commentBody')) && !!(await b.textContent('#commentStatus')),
    'Ungültiger Kommentar bleibt korrigierbar'
  );
  await b.keyboard.press('Escape');
  await item(b, 'startet').getByText('Kommentieren', { exact: true }).click();
  await b.fill('#commentBody', 'Bitte einen Termin nennen.');
  await b.click('#commentForm .primary');
  await item(h, 'startet', true).locator('summary').click();
  await item(b, 'beginnt').getByText('Unterstützen', { exact: true }).click();
  await h.waitForFunction(() => released().some((p) => p.likes));
  check(
    await item(h, 'startet', true)
      .locator('details')
      .evaluate((d) => d.open),
    'Kommentar bleibt beim Eintreffen einer Stimme offen'
  );
  await h.click('#qaPause');
  await stage.waitForFunction(() => lastScreen.paused);
  await h.click('#toggleWall');
  await stage.waitForFunction(() => !!lastScreen.wall);
  check(!/einreichen/i.test(await stage.textContent('#phase')), 'Pausierte Bühne fordert keine Einreichung');
  await h.click('#qaPause');
  await b.waitForFunction(() => !paused);
  await item(h, 'startet', true)
    .getByRole('button', { name: /bündeln|Zusammenführen/ })
    .click();
  await h.waitForFunction(() => !$('mergeConfirm').disabled);
  await item(b, 'startet').getByText('Unterstützen', { exact: true }).click();
  await h.waitForFunction(() => released().every((p) => p.likes === 1));
  await h.click('#mergeConfirm');
  check(
    await h.evaluate(() => released().length === 2),
    'Geänderte Überschneidung erfordert erneute Bestätigung'
  );
  await h.click('#mergeConfirm');
  await h.locator('#published .sources summary').click();
  await h.locator('#published .conversation').evaluate((d) => (d.open = false));
  await b
    .locator('#questionsFeed')
    .getByRole('button', { name: /Unterstützt/ })
    .first()
    .click();
  await h.waitForFunction(() => released().length === 1 && released()[0].likes === 0);
  check(
    (await h.locator('#published .sources').evaluate((d) => d.open)) &&
      !(await h.locator('#published .conversation').evaluate((d) => d.open)),
    'Bei gebündelten Fragen bleiben die Originale geöffnet'
  );
  await h.getByRole('button', { name: 'Fragen trennen' }).click();
  await h.waitForFunction(() => released().length === 2);
  await h.click('#qaTools5');
  await h.locator('#contextBody5').getByText('Zuständigkeit').first().click();
  await h.locator('#contextBody5 select').selectOption('In Klärung');
  await h.locator('#contextBody5 .primary').click();
  const removeQuestion = async (text) => {
    await item(helper, text, true)
      .locator(':scope > .actions')
      .getByText('Entfernen', { exact: true })
      .click();
    await h.waitForFunction((text) => !released().some((p) => p.text.includes(text)), text);
  };
  await ask(a, 'Zurückgezogener Text');
  await h.waitForFunction(() => released().length === 3);
  await h.click('#qaTools5');
  await h.getByText(/100 Punkte auf/).click();
  await removeQuestion('Zurückgezogener');
  await h.click('#apply');
  check(
    await h.evaluate(() => round === 1 && !active().q.slide?.fromQA5),
    'Zurückgezogene Fragen werden nicht als neue Abstimmung veröffentlicht'
  );
  if (await h.isVisible('#context5')) await h.keyboard.press('Escape');
  await ask(a, 'Keine Auswertung');
  await h.waitForFunction(() => released().length === 3);
  // Simulate only the configured model endpoint. Keep a record of what would be sent.
  await h.evaluate(() => {
    cap5.ai = true;
    user3 = 'test';
    window.modelCalls = [];
    api3 = async (op, fields) => {
      if (op !== 'ai') throw Error('Unerwarteter Aufruf');
      window.modelCalls.push(fields);
      return { items: ['Testantwort'] };
    };
  });
  await h.click('#reports');
  await h.click('#insights5');
  check((await h.textContent('#contextBody5')).includes('In Klärung'), 'Interner Status in Einblicken');
  await removeQuestion('Keine Auswertung');
  const [book] = await Promise.all([
    h.waitForEvent('download'),
    h.getByText('Entscheidungen als Excel', { exact: true }).click()
  ]);
  const rows = require('node:fs').readFileSync(await book.path(), 'utf8');
  check(
    rows.includes('Pilotprojekt') && !rows.includes('Keine Auswertung'),
    'Entfernte Frage fehlt in Excel auch bei geöffnetem Dialog'
  );
  await h.getByText('Freigegebene Fragen mit Team-KI zusammenfassen').click();
  check(
    await h.evaluate(
      () =>
        modelCalls.length === 1 &&
        modelCalls[0].text.includes('Pilotprojekt') &&
        !modelCalls[0].text.includes('Keine Auswertung')
    ),
    'Zusammenfassung enthält ausschließlich weiterhin freigegebene Fragen'
  );
  await h.click('#context5 .dismiss');
  await h.click('#qaTab');
  await ask(a, 'Keine Kategorisierung');
  await h.waitForFunction(() => released().length === 3);
  await h.click('#assistQA');
  await removeQuestion('Keine Kategorisierung');
  await h.click('#ai3');
  check(
    await h.evaluate(() => modelCalls.length === 1 && $('analysisNote').textContent.includes('geändert')),
    'Veraltete Themenanalyse sendet keine Daten'
  );
  await h.keyboard.press('Escape');
  await h.evaluate(() => {
    cap5.ai = false;
    user3 = '';
  });
  await helper.locator('#published').getByText('Antworten', { exact: true }).first().click();
  await h.click('#inviteTeam');
  await h.click('#revokeTeam');
  await helper.waitForFunction(() => sessionEnded);
  check(!(await helper.isVisible('#replyDialog')), 'Widerruf schließt private Dialoge der Mitmoderation');
  await b.locator('#questionsFeed').getByText('Kommentieren', { exact: true }).first().click();
  await b.fill('#commentBody', 'Mein Entwurf');
  await h.click('#present');
  await h.click('#finish');
  await b.waitForFunction(() => sessionEnded);
  check(
    !(await b.isVisible('#commentDialog')) && (await b.isVisible('#gquestion')),
    'Sitzungsende beendet auch geöffnete Eingaben'
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(checks, []);
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
