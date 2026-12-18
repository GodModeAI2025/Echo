const assert = require('node:assert/strict');
const localLive = require('./local-live.cjs');

localLive(async ({ c, base, errors }) => {
  const host = await c.newPage();
  await host.goto(base);
  const code = 'eingang-123';
  await host.click('#qaSetup');
  await host.fill('#access', code);
  await host.keyboard.press('Escape');
  await host.click('#go');
  await host.waitForFunction(() => peer?.open);
  const join = await host.evaluate(() => urlWith('join=' + room));
  const first = await c.newPage();
  await first.setViewportSize({ width: 375, height: 820 });
  await first.goto(join);
  await first.waitForSelector('#gate[open]');

  // An individual ICE candidate can fail while the established data channel is still usable.
  const original = await first.evaluate(() => {
    window.beforeWarning = channel;
    const saved = { room, identity, peerId: peer.id };
    peer.emit('error', { type: 'webrtc' });
    return saved;
  });
  const enter = async (page) => {
    await page.fill('#code', code);
    await page.click('#unlock button');
    await page.waitForFunction(() => online && channel?.open);
  };
  await enter(first);
  assert(await first.evaluate(() => window.beforeWarning === channel), 'Warning replaced the channel');
  assert.equal(await first.evaluate(() => peer.id), original.peerId);
  await first.click('#choices [data-value="4"]');
  await first.click('#send');
  await first.waitForFunction(() => confirmed === 4 && pending === null);

  const checkActive = async (page) => {
    await page.waitForFunction(() => online && channel?.open && confirmed === 4 && pending === null);
    const connected = await page.evaluate(() => ({
      identity,
      saved: sessionStorage.getItem('echo-' + room),
      peerId: peer.id
    }));
    assert.equal(connected.identity, original.identity);
    assert.equal(connected.saved, original.identity);
    assert.deepEqual(
      await host.evaluate((id) => {
        const card = active();
        return [people.size, people.get(id)?.peer, card.votes.size, card.votes.get(keyFor(card, id))];
      }, original.identity),
      [1, connected.peerId, 1, 4]
    );
  };
  await checkActive(first);
  console.log('PASS non-fatal WebRTC warning while entering the access code');

  // Model Duplicate Tab: same room and copied sessionStorage, but a separate live connection.
  const duplicate = await c.newPage();
  await duplicate.addInitScript(({ room, identity }) => {
    sessionStorage.setItem('echo-' + room, identity);
  }, original);
  await duplicate.goto(join);
  await enter(duplicate);
  const resume = (page) => page.locator('#resumeHere5');
  const stopped = async (page) => {
    await resume(page).waitFor({ state: 'visible' });
    assert.equal((await resume(page).innerText()).trim(), 'Hier weiter teilnehmen');
    assert.equal(await page.evaluate(() => online), false);
  };
  await stopped(first);
  await checkActive(duplicate);
  // Wait beyond the normal first retry (1.5 s), including a network-change event.
  await first.bringToFront();
  await first.evaluate(() => window.dispatchEvent(new Event('online')));
  await first.waitForTimeout(2200);
  await stopped(first);
  await checkActive(duplicate);
  await resume(first).click();
  await stopped(duplicate);
  await checkActive(first);
  assert(await resume(first).isHidden());
  console.log('PASS duplicated tab, explicit takeover, one guest and one preserved vote');

  // A healthy channel should answer on resume and stay open.
  await first.evaluate(() => {
    window.beforeNetworkChange = channel;
    const sendNow = channel.send.bind(channel);
    channel.send = (msg, ...args) => {
      if (msg.type === 'ping5') window.lastProbe = { seq: msg.seq, time: performance.now() };
      return sendNow(msg, ...args);
    };
    channel.on('data', (msg) => {
      if (msg.type === 'pong5') window.lastPong = msg.seq;
    });
    window.dispatchEvent(new Event('pageshow'));
  });
  await first.waitForFunction(
    () => Number.isSafeInteger(window.lastProbe?.seq) && window.lastPong === window.lastProbe.seq
  );
  assert(await first.evaluate(() => channel === window.beforeNetworkChange && online));

  // Corrupt only the host's pong on the current channel. The data channel itself remains open.
  await host.evaluate((id) => {
    const current = people.get(id);
    const sendNow = current.send.bind(current);
    current.send = (msg, ...args) =>
      sendNow(msg.type === 'pong5' ? { ...msg, seq: 'wrong-' + msg.seq } : msg, ...args);
  }, original.identity);
  await first.evaluate(() => window.dispatchEvent(new Event('online')));
  await first.waitForFunction(() => window.lastProbe && window.lastPong === 'wrong-' + window.lastProbe.seq);
  await first.waitForFunction(() => online && channel?.open && channel !== window.beforeNetworkChange, null, {
    timeout: 20000
  });
  assert(await first.evaluate(() => performance.now() - window.lastProbe.time >= 7900));
  await checkActive(first);
  await stopped(duplicate);
  assert.deepEqual(errors, []);
  console.log('PASS healthy ping, wrong pong ignored, reconnect retains vote and tab identity');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
