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
        'x-echo-request': '3',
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
