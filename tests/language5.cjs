const assert = require('node:assert/strict');
const localLive = require('./local-live.cjs');

localLive(async ({ c, base, errors }) => {
  // This is also a built-in template string. Here the host enters it by hand.
  const question = 'Wie gut konntest du folgen?';
  const submission = 'Gibt es die Übungen vom Donnerstag auch für die nächste Gruppe?';
  const label = async (page, selector, expected) => {
    const node = page.locator(selector);
    await node.waitFor();
    assert.equal((await node.textContent()).trim(), expected, selector);
  };
  const layout = async (page, selector = 'html') => {
    const overflow = await page.locator(selector).evaluate((el) => el.scrollWidth - el.clientWidth);
    assert(overflow <= 2, selector + ' overflows by ' + overflow + 'px at ' + page.viewportSize().width);
  };
  const language = async (page, lang, dialog) => {
    await page.click(dialog ? dialog + '[open] [data-lang5]' : '#lang5');
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang && sessionStorage.getItem('echo-ui-lang') === lang,
      lang
    );
    if (dialog) assert(await page.isVisible(dialog + '[open]'), dialog + ' closed on language change');
    await layout(page, dialog);
  };

  const remoteFonts = [];
  c.on('request', (req) => {
    const url = new URL(req.url());
    if (
      ['fonts.gstatic.com', 'fonts.googleapis.com', 'fonts.google.com'].includes(url.hostname) ||
      (req.resourceType() === 'font' && url.protocol !== 'data:')
    )
      remoteFonts.push(req.url());
  });
  for (const width of [320, 1280]) {
    const open = async (url) => {
      const page = await c.newPage();
      await page.setViewportSize({ width, height: 820 });
      await page.goto(url);
      return page;
    };
    const host = await open(base);
    await label(host, '#go', 'Sitzung starten');
    await language(host, 'en');
    await label(host, '#go', 'Start session');
    await host.reload();
    await label(host, '#go', 'Start session');
    assert.equal(await host.evaluate(() => sessionStorage.getItem('echo-ui-lang')), 'en');
    assert.equal(await host.getAttribute('html', 'lang'), 'en');
    assert(
      await host.evaluate(async () =>
        (await document.fonts.load('16px Manrope')).some((font) => font.status === 'loaded')
      )
    );
    const flowSummary = '#datenschutz[open] #flowDetails5[open] summary';
    const checkFlows = async (page, english) => {
      await label(
        page,
        flowSummary,
        english ? 'Data flows and server locations' : 'Datenflüsse und Serverstandorte'
      );
      await layout(page, '#datenschutz');
      const body = await page.innerText('#flowDetails5');
      for (const phrase of ['GitHub Pages', '0.peerjs.com', 'stun.l.google.com:19302', 'WebRTC', 'TURN']) {
        assert(body.includes(phrase), phrase);
      }
      assert(body.includes(english ? 'United States' : 'USA'));
      assert(
        body.includes(english ? 'before you enter an access code' : 'vor der Eingabe eines Zugangscodes')
      );
      assert(body.includes(english ? 'unconfirmed' : 'nicht bestätigt'));
    };
    const info = await open(base + '#datenfluesse');
    await checkFlows(info, false);
    assert(await info.evaluate(() => !peer));
    assert(
      await info.locator(flowSummary).evaluate((summary) => {
        const header = document.querySelector('#datenschutz > .row').getBoundingClientRect();
        return summary.getBoundingClientRect().top >= header.bottom - 2;
      })
    );
    await language(info, 'en', '#datenschutz');
    await checkFlows(info, true);
    await info.keyboard.press('Escape');
    await info.waitForFunction(() => !location.hash);
    await info.close();
    await host.click('.settings a[href="#datenfluesse"]');
    await checkFlows(host, true);
    await host.keyboard.press('Escape');
    await host.click('#privacy');
    assert.match(await host.textContent('#fontPrivacy5'), /without connecting to Google Fonts/);
    await label(host, '#datenschutz[open] #privacyTitle5', 'Privacy notice');
    await language(host, 'de', '#datenschutz');
    await label(host, '#privacyTitle5', 'Datenschutzerklärung');
    assert.match(await host.textContent('#fontPrivacy5'), /ohne Verbindung zu Google Fonts/);
    await language(host, 'en', '#datenschutz');
    await label(host, '#privacyTitle5', 'Privacy notice');
    await host.keyboard.press('Escape');

    await host.click('#licenses5');
    await label(host, '#lizenzen[open] h2', 'Licenses');
    const urls = await host.locator('#lizenzen li a').evaluateAll((nodes) => nodes.map((a) => a.href));
    for (const repo of [
      'mrdoob/three.js',
      'peers/peerjs',
      'kazuhikoarase/qrcode-generator',
      'googlefonts/manrope',
      'mozilla/pdf.js',
      '101arrowz/fflate'
    ]) {
      assert(urls.includes('https://github.com/' + repo), repo);
    }
    await host.click('#lizenzen summary');
    const texts = await host.innerText('#notices5');
    for (const name of [
      'Mark Zimmermann',
      'three.js authors',
      'Michelle Bu and Eric Zhang',
      'Kazuhiko Arase',
      'The Manrope Project Authors'
    ])
      assert(texts.includes(name), name);
    await language(host, 'de', '#lizenzen');
    await label(host, '#licensesTitle5', 'Lizenzen');
    assert.equal(await host.innerText('#notices5'), texts);
    await language(host, 'en', '#lizenzen');
    await host.click('#lizenzen .legalClose5');
    const legal = await open(base + '#lizenzen');
    await label(legal, '#lizenzen[open] h2', 'Lizenzen');
    await legal.keyboard.press('Escape');
    await legal.waitForFunction(() => !location.hash);
    // Do not translate names or authored values that coincide with UI strings.
    await language(legal, 'en');
    await legal.evaluate(() => {
      const sample = document.createElement('section');
      sample.id = 'authored';
      document.body.append(sample);
      cloud(sample, [{ label: 'Mut', value: 1 }]);
      showLeaderboard([{ name: 'Freude', points: 4, possible: 5 }], sample);
      ballot(sample, { kind: 'rank', opts: ['Mut', 'Freude'] }, null);
      ballot(sample, { kind: 'checkmatrix', opts: ['Mut'], columns: ['Freude'] }, null);
      receiptPlay5({
        receipt5: { date: Date.now(), count: 1, title: 'Mut' },
        alias: 'Freude',
        points: 4,
        possible: 5
      });
    });
    const checkOriginals = async () => {
      assert.equal(await legal.textContent('#authored .wordStrip span'), 'Mut');
      assert.equal(await legal.getAttribute('#authored .wordStrip span', 'aria-label'), 'Mut · 1');
      assert.equal(await legal.textContent('#authored .scoreRow span'), 'Freude');
      assert.match(await legal.locator('#authored .answers button').first().textContent(), /Mut/);
      assert.equal(await legal.textContent('#authored fieldset label span'), 'Freude');
      assert.equal(await legal.textContent('#receipt5 strong'), 'Freude');
      assert.equal(await legal.textContent('#receipt5 p span:first-child'), 'Mut');
    };
    await checkOriginals();
    await legal.click('#authored .answers button:first-child');
    await language(legal, 'de');
    await checkOriginals();
    await language(legal, 'en');
    await checkOriginals();
    await legal.close();
    console.log('PASS', width, 'local Manrope, privacy, license links, notices and direct route');
    await host.click('#queue .editQ');
    await host.fill('#entry', question);
    await host.selectOption('#range', '10');
    await host.fill('#left', 'Kaum');
    await host.fill('#right', 'Durchgehend');
    await host.check('#hideFirst');
    for (const lang of ['de', 'en']) {
      await language(host, lang, '#builder');
      await label(host, '#submit', lang === 'de' ? 'Übernehmen' : 'Apply');
      assert.equal(await host.inputValue('#entry'), question);
      assert.equal(await host.inputValue('#range'), '10');
      assert.equal(await host.inputValue('#left'), 'Kaum');
      assert.equal(await host.inputValue('#right'), 'Durchgehend');
      assert(await host.isChecked('#hideFirst'));
    }
    await host.click('#submit');
    for (const lang of ['de', 'en']) {
      await language(host, lang);
      await label(host, '#queue .editQ > span:last-child', question);
      assert.equal(await host.evaluate(() => plan[0].question), question);
    }
    console.log('PASS', width, 'language persistence, privacy, editor draft and plan');

    await host.click('#go');
    await host.waitForFunction(() => peer?.open);
    const guest = await open(await host.evaluate(() => urlWith('join=' + room)));
    await guest.waitForFunction(() => online && channel?.open);
    const guestChannel = await guest.evaluateHandle(() => channel);
    const hostChannel = await host.evaluateHandle(() => [...people.values()][0]);
    const connected = async () => {
      assert(await guestChannel.evaluate((before) => before === channel && channel.open && online));
      assert(
        await hostChannel.evaluate(
          (before) => peer.open && people.size === 1 && [...people.values()][0] === before && before.open
        )
      );
    };
    await label(guest, '#send', 'Abstimmen');
    await guest.click('#choices [data-value="8"]');
    await language(guest, 'en');
    await label(guest, '#send', 'Vote');
    const invitation = guest.url();
    await guest.click('#guest a[href="#datenfluesse"]');
    await checkFlows(guest, true);
    await guest.keyboard.press('Escape');
    assert.equal(guest.url(), invitation);
    await connected();
    console.log('PASS', width, 'data flows, public deep link, live guest URL and connection');
    await label(guest, '#gquestion', question);
    assert.equal(await guest.getAttribute('#choices [data-value="8"]', 'aria-pressed'), 'true');
    await language(host, 'de');
    await label(host, '#reviewNow5', 'Freigaben (0)');
    await label(host, '#question', question);
    await connected();
    await guest.click('#send');
    await guest.waitForFunction(() => confirmed === 8 && pending === null);
    await language(host, 'en');
    await label(host, '#question', question);
    await language(guest, 'de');
    await label(guest, '#send', 'Gesendet ✓');
    await connected();

    await guest.click('#gQA');
    await guest.fill('#postText', submission);
    await language(guest, 'en');
    assert.equal(await guest.inputValue('#postText'), submission);
    await label(guest, '#post', 'Submit');
    await guest.click('#post');
    await host.locator('#reviewNow5').filter({ hasText: 'Approvals (1)' }).waitFor();
    assert.equal(await guest.locator('#questionsFeed article').count(), 0);
    await host.click('#reviewNow5');
    await label(host, '#checkList5 h3', submission);
    await language(host, 'de', '#check5');
    await label(host, '#checkList5 .primary', 'Freigeben');
    await language(host, 'en', '#check5');
    await label(host, '#checkList5 h3', submission);
    await host.locator('#checkList5').getByRole('button', { name: 'Approve', exact: true }).click();
    await host.keyboard.press('Escape');
    await label(host, '#reviewNow5', 'Approvals (0)');
    await label(guest, '#questionsFeed article h3', submission);
    await language(guest, 'de');
    await label(guest, '#questionsFeed article h3', submission);
    await connected();
    assert.deepEqual(await host.evaluate(() => [released()[0].text, ...active().votes.values()]), [
      submission,
      8
    ]);
    assert.equal(await guest.evaluate(() => confirmed), 8);
    await guest.close();
    await host.close();
    console.log('PASS', width, 'independent host and guest language, live vote, connection and Q&A approval');
  }
  assert.deepEqual(remoteFonts, []);
  assert.deepEqual(errors, []);
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
