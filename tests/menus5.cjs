const assert = require('node:assert/strict');
const localLive = require('./local-live.cjs');
const path = require('node:path');
localLive(async ({ c, base, errors }) => {
  const h = await c.newPage();
  await h.goto(base);
  await h.waitForSelector('#go');
  await h.setViewportSize({ width: 1400, height: 940 });
  const noOp = async (page) => {
    const current = page.viewportSize();
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => {
        const root = [...document.querySelectorAll('dialog[open]')].at(-1) || document.documentElement;
        return root.scrollWidth - root.clientWidth;
      });
      assert(overflow <= 2, 'Horizontal overflow at ' + width + 'px');
    }
    await page.setViewportSize(current);
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter(
          (el) =>
            el.getClientRects().length &&
            !el.disabled &&
            !el.onclick &&
            !(el.type === 'submit' && el.form && (el.form.method === 'dialog' || el.form.onsubmit))
        )
        .map((x) => x.id || x.textContent.trim())
    );
    assert.deepEqual(missing, [], 'Visible buttons without action: ' + missing.join(', '));
  };
  const screen = async (name) => {
    if (process.env.ECHO_SCREENS)
      await h.screenshot({ path: path.join(process.env.ECHO_SCREENS, name + '.png') });
  };
  await noOp(h);
  await screen('overview5');
  for (const [id, panel] of [
    ['qaSetup', 'qaConfig'],
    ['themeSetup', 'themeDialog'],
    ['roomsSetup', 'workspace'],
    ['extras', 'tools3'],
    ['preflight5', 'context5'],
    ['add', 'builder'],
    ['allFormats', 'library'],
    ['templates', 'templateDialog'],
    ['help', 'info']
  ]) {
    await h.click('#' + id);
    await h.waitForSelector('#' + panel);
    await noOp(h);
    if (id === 'allFormats') await screen('gallery5');
    if (id === 'preflight5' || id === 'help') {
      await h.click('#' + panel + ' a[href="#datenfluesse"]');
      await h.waitForSelector('#datenschutz[open] #flowDetails5[open]');
      await h.keyboard.press('Escape');
      assert(await h.isVisible('#' + panel + '[open]'));
    }
    if (id === 'preflight5') {
      await h.getByRole('button', { name: 'Verbindung prüfen' }).click();
      await h.getByRole('button', { name: 'Testlink kopieren' }).click();
      const check = await c.newPage();
      await check.goto(await h.evaluate(() => window.copied));
      await check.getByRole('button', { name: 'Verbindung prüfen' }).click();
      for (const page of [h, check])
        await page.locator('#checkStatus5').filter({ hasText: 'Erfolgreich' }).waitFor();
      await check.close();
      assert(await h.evaluate(() => !started && !posts.size));
    }
    await h.keyboard.press('Escape');
    await h.waitForSelector('#' + panel, { state: 'hidden' });
  }
  await h.uncheck('#qaOn');
  await h.click('#qaSetup');
  assert(await h.isHidden('#automatic'));
  assert(await h.isVisible('#access'));
  await h.keyboard.press('Escape');
  await h.click('#only');
  await h.click('#extras');
  assert(await h.isVisible('#planToolsHint5'));
  assert(await h.isHidden('#planExport'));
  await h.keyboard.press('Escape');
  await h.click('#roomsSetup');
  const [copy] = await Promise.all([c.waitForEvent('page'), h.click('#newRoom')]);
  await copy.waitForSelector('#themeDialog[open]');
  assert.equal(await copy.getAttribute('#only', 'aria-pressed'), 'true');
  await copy.close();
  await h.keyboard.press('Escape');
  await h.click('#go');
  await h.waitForFunction(() => peer?.open);
  const g = await c.newPage();
  await g.goto(await h.evaluate(() => urlWith('join=' + room)));
  await g.waitForFunction(() => online);
  await noOp(g);
  await noOp(h);
  await g.fill('#postText', 'Wie läuft die Einführung in den Standorten ab?');
  await g.click('#post');
  await h.waitForFunction(() => posts.size === 1);
  await screen('pending5');
  await h.click('#reviewNow5');
  await noOp(h);
  await screen('freigabe5');
  await h.click('#checkList5 .primary');
  await h.click('#check5 .row .dismiss');
  await g.waitForFunction(() => guestFeed.size === 1);
  await noOp(g);
  await h.click('#qaTab');
  await noOp(h);
  await h.click('#qaTools5');
  await noOp(h);
  await h.keyboard.press('Escape');
  await h.click('#reports');
  await noOp(h);
  await h.click('#exportMore');
  await noOp(h);
  assert(await h.isHidden('#dispatch'));
  assert(await h.isHidden('#includePoll'));
  await h.uncheck('#includeQA');
  await h.uncheck('#includeStats');
  assert(await h.isDisabled('#xlsx'));
  assert.match(await h.textContent('#exportNote'), /mindestens einen Bereich/);
  await h.check('#includeStats');
  assert(await h.isEnabled('#xlsx'));
  await h.keyboard.press('Escape');
  await h.click('#present');
  await h.click('#finish');
  await noOp(h);
  assert.equal(await h.isVisible('#reviewBar5'), false);
  assert.deepEqual(errors, []);
  console.log('PASS menu navigation, only Q&A, review, participant and export controls');
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
