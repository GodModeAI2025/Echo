import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { echoServer } from '../server/server.mjs';
const token = () => randomBytes(24).toString('hex');
async function serverFixture(t, opts = {}) {
  const users = { owner: token(), guest: token(), other: token() };
  const s = echoServer({ users, dbFile: ':memory:', ...opts });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  t.after(() => s.close());
  return async (who, op, body = {}, status = 200, headers = {}) => {
    const r = await fetch('http://127.0.0.1:' + s.address().port + '/api/echo', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-echo-request': '4',
        ...(who ? { authorization: 'Bearer ' + users[who] } : {}),
        ...headers
      },
      body: JSON.stringify({ op, ...body })
    });
    assert.equal(r.status, status, op);
    return r.json();
  };
}
test('Workspace sharing, role enforcement, withdrawal, published survey isolation and closure', async (t) => {
  const call = await serverFixture(t);
  await call(null, 'list', {}, 401);
  await call('owner', 'list', {}, 403, { origin: 'https://example.test' });
  const { id: space } = await call('owner', 'create', { title: 'Forschung' });
  await call('other', 'browse', { space }, 403);
  await call('owner', 'add', { space, name: 'guest' });
  assert.equal((await call('guest', 'list')).spaces.length, 1);
  await call('guest', 'add', { space, name: 'other' }, 403);
  const { id: plan } = await call('guest', 'save', {
    space,
    title: 'Plan',
    plan: { questions: [{ title: 'Probe' }] }
  });
  assert.equal((await call('owner', 'load', { id: plan, space })).data.questions.length, 1);
  await call(null, 'read', { id: plan }, 404);
  await call('owner', 'publish', { space, title: 'Quiz', slides: [{ kind: 'quiz', title: 'A' }] }, 400);
  const { id } = await call('owner', 'publish', {
    space,
    title: 'Studie',
    slides: [{ kind: 'choice', title: 'A', opts: ['Ja', 'Nein'], correct: [1] }]
  });
  const publicData = await call(null, 'read', { id });
  assert(!('correct' in publicData.slides[0]));
  const visitor = token().slice(0, 32);
  await call(null, 'submit', { id, visitor, answers: [10] }, 400);
  for (const v of [0, 1]) await call(null, 'submit', { id, visitor, answers: [v] });
  const item = await call('guest', 'load', { space, id });
  assert.equal(item.answers.length, 1);
  assert.deepEqual(item.answers[0].values, [1]);
  assert.equal((await call('owner', 'browse', { space })).items.find((i) => i.id === id).total, 1);
  await call('owner', 'toggle', { id, space });
  await call(null, 'read', { id }, 404);
  await call(null, 'submit', { id, visitor, answers: [1] }, 404);
  await call('owner', 'remove', { space, name: 'guest' });
  await call('guest', 'load', { space, id }, 403);
  await call('owner', 'delete', { space, id });
  await call('owner', 'load', { space, id }, 404);
});
test('SSO identity only through an authenticated reverse proxy', async (t) => {
  const key = token(),
    call = await serverFixture(t, { proxyKey: key, requireSSO: true });
  await call(null, 'list', {}, 401, { 'x-echo-user': 'alice' });
  await call('owner', 'list', {}, 401);
  const data = await call(null, 'list', {}, 200, { 'x-echo-user': 'alice', 'x-echo-proxy': key });
  assert.equal(data.user, 'alice');
});
test('Webhook opt-in, signature, duplicate blocking, failure retry and automatic closure', async (t) => {
  const secret = token(),
    sent = [];
  let fail = false;
  const call = await serverFixture(t, {
    hook: 'https://example.test/receiver',
    hookUser: 'owner',
    hookSecret: secret,
    transport: async (url, request) => {
      assert.equal(url, 'https://example.test/receiver');
      sent.push(request);
      return { ok: !fail };
    }
  });
  const data = {
    session: 'f'.repeat(32),
    active: 4,
    qa: 2,
    counts: [1, 3],
    text: 'ignored',
    destination: 'ignored'
  };
  await call('guest', 'dispatch', data, 403);
  await call('owner', 'dispatch', { ...data, counts: ['No'] }, 400);
  await call('owner', 'dispatch', data);
  assert.equal((await call('owner', 'dispatch', data)).duplicate, true);
  assert.equal(sent.length, 1);
  assert(!sent[0].body.includes('ignored'));
  const { createHmac } = await import('node:crypto');
  assert.equal(
    sent[0].headers['x-echo-signature'],
    createHmac('sha256', secret).update(sent[0].body).digest('hex')
  );
  const { id: space } = await call('owner', 'create', { title: 'Test' });
  const { id } = await call('owner', 'publish', {
    space,
    title: 'Test',
    slides: [{ kind: 'classic', title: 'V', min: 1, max: 5 }]
  });
  await call('owner', 'automation', { space, id, enabled: true });
  await call(null, 'submit', { id, visitor: 'a'.repeat(32), answers: [5] });
  assert.equal(sent.length, 1);
  fail = true;
  assert.equal((await call('owner', 'toggle', { space, id })).delivery.state, 'failed');
  fail = false;
  assert.equal((await call('owner', 'resend', { space, id })).state, 'sent');
  assert.equal((await call('owner', 'resend', { space, id })).duplicate, true);
  assert.equal(sent.length, 3);
  assert.equal(sent[1].headers['idempotency-key'], sent[2].headers['idempotency-key']);
  assert.deepEqual(JSON.parse(sent[1].body), { type: 'survey.closed', survey: id, submissions: 1 });
  assert((await call('owner', 'receipts')).entries.some((e) => e.attempts === 2));
});
test('Hosted branch validation and progress only for the workspace', async (t) => {
  const call = await serverFixture(t);
  const { id: space } = await call('owner', 'create', { title: 'Team' });
  const s = {
    kind: 'survey',
    title: 'Rückmeldung',
    flow: true,
    parts: [
      { kind: 'classic', min: 1, max: 5, title: 'Einschätzung', required: true },
      { kind: 'short', title: 'Warum?', required: true, when: { from: 0, op: 'lt', value: '3' } }
    ]
  };
  const { id } = await call('owner', 'publish', { space, title: 'Plan', slides: [s] });
  const v = { id, visitor: 'a'.repeat(32) };
  await call(null, 'visit', { ...v, k: 0, i: 2, event: 'seen' }, 400);
  await call(null, 'visit', { ...v, k: 0, i: 0, event: 'seen' });
  await call(null, 'visit', { ...v, k: 0, i: 0, event: 'forward' });
  await call(null, 'submit', { ...v, answers: [[5, 'stale']] }, 400);
  await call(null, 'submit', { ...v, answers: [[5, null]] });
  let r = await call('owner', 'load', { id, space });
  assert.equal(r.funnels[0][0].weiter, 1);
  assert.equal(r.funnels[0][1].bedingtAusgelassen, 1);
  assert(!('funnels' in (await call(null, 'read', { id }))));
  await call('guest', 'load', { id, space }, 403);
  await call('owner', 'dispatch', { session: 'f'.repeat(32), qa: 1 }, 403);
});
test('Team authors change individual slides, keep internal comments, and reject a stale overwrite', async (t) => {
  const call = await serverFixture(t);
  const { id: space } = await call('owner', 'create', { title: 'Projektrunde' });
  await call('owner', 'add', { space, name: 'guest' });
  const { id } = await call('owner', 'save', {
    space,
    title: 'Plan',
    plan: {
      questions: [
        { type: 'text', question: 'Einstieg' },
        { type: 'text', question: 'Abschluss' }
      ]
    }
  });
  const data = await call('guest', 'collab5', { space, id });
  const slide = { kind: 'text', title: 'Inhalt', view: 'text', desc: 'Beispiel' };
  await call('other', 'collab5', { space, id }, 403);
  await call('owner', 'editShared5', { space, id, index: 0, key: data.keys[0], slide });
  await call('guest', 'editShared5', { space, id, index: 0, key: data.keys[0], slide }, 409);
  await call('guest', 'editShared5', { space, id, index: 1, key: data.keys[1], slide });
  await call('guest', 'commentShared5', { space, id, index: 0, text: 'Interner Kommentar' });
  const updated = await call('owner', 'collab5', { space, id, stamp: data.stamp });
  assert.equal(updated.questions[0].question, slide.title);
  assert.equal(updated.comments[0].author, 'guest');
  assert(!JSON.stringify(await call('owner', 'load', { space, id })).includes('Interner Kommentar'));
  assert((await call('guest', 'collab5', { space, id, stamp: updated.stamp })).unchanged);
  await call('owner', 'remove', { space, name: 'guest' });
  await call('guest', 'collab5', { space, id }, 403);
});
