const assert = require('node:assert/strict');
const localLive = require('./local-live.cjs');

localLive(async ({ c, base, errors }) => {
  const host = await c.newPage();
  await host.goto(base);
  await host.click('#only');
  await host.click('#go');
  await host.waitForFunction(() => peer?.open);
  await host.click('#qaTab');
  await host.check('#qaAuto');
  const url = await host.evaluate(() => urlWith('join=' + room));
  const guest = async () => {
    const page = await c.newPage();
    await page.setViewportSize({ width: 375, height: 820 });
    await page.goto(url);
    await page.waitForFunction(() => online && guestQAOptions.automatic);
    return page;
  };
  const author = await guest();
  const participant = await guest();
  const draft = participant.locator('#postText');
  const original = 'Wann startet das Pilotprojekt in Berlin?';
  await author.fill('#postText', original);
  await author.click('#post');
  await participant.waitForFunction(() => guestFeed.size === 1);
  // Hold just this outgoing action. Nothing has reached the host at the time of the click.
  const hold = async () => {
    await participant.evaluate(() => {
      const current = channel;
      const sendNow = current.send.bind(current);
      current.send = (data, ...args) => {
        if (data.type !== 'like') return sendNow(data, ...args);
        current.send = sendNow;
        window.releaseLike = () => sendNow(data, ...args);
      };
    });
    await draft.fill(original);
    await participant.getByRole('button', { name: 'Stattdessen unterstützen' }).click();
    assert.equal(await draft.inputValue(), original, 'The draft must survive until acknowledgement');
    assert(await participant.isDisabled('#post'));
    assert(await participant.isDisabled('#similarGuest button'));
  };
  const release = () => participant.evaluate(() => window.releaseLike());
  const undo = async () => {
    await participant.getByText('Unterstützt ✓', { exact: true }).click();
    await participant.waitForFunction(() => ![...guestFeed.values()][0].liked);
  };
  await hold();
  // Let the public feed through but hold the host's private confirmation.
  await host.evaluate(
    (id) => {
      const current = people.get(id);
      const sendNow = current.send.bind(current);
      current.send = (data, ...args) => {
        if (data.type !== 'qaSupport5') return sendNow(data, ...args);
        current.send = sendNow;
        window.releaseConfirmation = () => sendNow(data, ...args);
      };
    },
    await participant.evaluate(() => identity)
  );
  await release();
  await participant.waitForFunction(() => [...guestFeed.values()][0].liked);
  assert.equal(await draft.inputValue(), original, 'A feed update alone must not erase a draft');
  await host.evaluate(() => window.releaseConfirmation());
  await participant.waitForFunction(() => !$('postText').value && !$('post').disabled);
  assert.equal(await host.evaluate(() => released()[0].likes), 1);
  assert.equal(await host.evaluate(() => posts.size), 1);
  await undo();

  await hold();
  // A replay of the previous acknowledgement for the same post belongs to the old request.
  await host.evaluate(() => window.releaseConfirmation());
  await host.locator('#published article').getByText('Hervorheben', { exact: true }).click();
  await participant.waitForFunction(() => [...guestFeed.values()][0].pinned);
  assert.equal(await draft.inputValue(), original);
  assert(await participant.isDisabled('#post'));
  const changed = 'Eine andere Frage zur Finanzierung';
  await draft.fill(changed);
  await release();
  await participant.waitForFunction(() => !$('post').disabled && [...guestFeed.values()][0].liked);
  assert.equal(await draft.inputValue(), changed, 'Edits during transmission must survive');
  await undo();

  // No acknowledgement. The normal timeout must re-enable the form after reconnecting.
  await hold();
  await participant.waitForFunction(() => !online, null, { timeout: 14000 });
  assert.equal(await draft.inputValue(), original);
  await participant.waitForFunction(() => online && guestFeed.size === 1 && !$('post').disabled);
  assert.equal(await draft.inputValue(), original);
  assert.equal(await host.evaluate(() => released()[0].likes), 0);

  // The host withdrew this contribution while the vote was travelling.
  await hold();
  await host.locator('#published article').getByText('Entfernen', { exact: true }).click();
  await participant.waitForFunction(() => guestFeed.size === 0);
  await release();
  await participant.waitForFunction(() => !$('post').disabled);
  assert.equal(await draft.inputValue(), original);
  assert.match(await participant.textContent('#postStatus'), /nicht mehr verfügbar/);
  assert.equal(await host.evaluate(() => released().length), 0);
  assert.deepEqual(errors, []);
  console.log('PASS suggested-question support, confirmation, edited draft, timeout, reconnect and removal');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
