import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createEvents } from '../server/events.mjs';
import { echoServer } from '../server/server.mjs';
const direct = process.env.ECHO_TEST_NO_PORT === '1';
const key = () => randomBytes(16).toString('hex');
async function fixture(t, restricted = false) {
  const dir = mkdtempSync(join(tmpdir(), 'echo-events-'));
  const users = { owner: key(), editor: key(), backup: key(), other: key() };
  let server;
  async function restart() {
    if (server) await new Promise((r) => server.close(r));
    if (direct) {
      const db = new DatabaseSync(join(dir, 'events.sqlite'));
      const events = createEvents(db, readFileSync(new URL('../index.html', import.meta.url), 'utf8'), {
        validUser: (name) => Object.hasOwn(users, name)
      });
      server = {
        events,
        close(done) {
          events.close();
          db.close();
          done();
        }
      };
      return;
    }
    server = echoServer({ users, dbFile: join(dir, 'events.sqlite') });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
  }
  await restart();
  t.after(async () => {
    await new Promise((r) => server.close(r));
    rmSync(dir, { recursive: true, force: true });
  });
  const base = () => 'http://127.0.0.1:' + server.address().port;
  let id;
  async function call(name, op, body = {}, status = 200, headers = {}) {
    if (direct) {
      let result,
        code = 200;
      try {
        result = server.events.request(name, { id, op, ...body });
      } catch (e) {
        if (!e.status) throw e;
        code = e.status;
        result = { error: e.eventHint };
      }
      assert.equal(code, status, op + ' ' + (result.error || ''));
      return result;
    }
    const res = await fetch(base() + '/api/events', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-echo-request': '5',
        ...(name ? { authorization: 'Bearer ' + users[name] } : {}),
        ...headers
      },
      body: JSON.stringify({ id, op, ...body })
    });
    const result = await res.json();
    assert.equal(res.status, status, op + ' ' + (result.error || ''));
    return result;
  }
  id = (await call('owner', 'create', { title: 'Betriebsversammlung', restricted })).id;
  const admin = (op, data = {}, name = 'owner', code = 200) =>
    call(name, 'manage').then((x) => call(name, op, { control: x.manage.control, ...data }, code));
  const guest = (visitor, op, data = {}, code = 200) =>
    call(null, op, { visitor, request: key(), ...data }, code);
  const items = async () => (await call('owner', 'manage')).items;
  const approve = async () => admin('bulk', { keys: (await items()).map((q) => q.id), action: 'public' });
  return { call, id, admin, guest, items, approve, restart, base, dbPath: join(dir, 'events.sqlite') };
}
test('Durable audience Q&A: union, withdrawal, overlap guard and nested split survive restart', async (t) => {
  const { call, items, admin, guest, approve, restart } = await fixture(t);
  const people = Array.from({ length: 17 }, key);
  for (const text of ['A', 'B', 'C']) await guest(people[0], 'ask', { text });
  await approve();
  const [a, b, c] = (await items()).map((q) => q.id);
  for (let i = 0; i < 12; i++) await guest(people[i], 'support', { key: a, value: true });
  for (let i = 7; i < 16; i++) await guest(people[i], 'support', { key: b, value: true });
  const data = await call('owner', 'preview', { key: a, other: b });
  assert.equal(data.count, 16);
  assert.equal(data.overlap, 5);
  await admin('join', { key: a, other: b, count: 15, overlap: 4 }, 'owner', 409);
  await admin('join', { key: a, other: b, ...data });
  assert.deepEqual(
    (await items()).map((q) => q.votes),
    [16, 0]
  );
  await restart();
  assert.deepEqual(
    (await items()).map((q) => q.votes),
    [16, 0]
  );
  await admin('split', { key: a, other: b });
  assert.deepEqual(
    (await items()).map((q) => q.votes),
    [12, 9, 0]
  );
  await admin('join', { key: a, other: b, ...data });
  await admin('join', { key: a, other: c, count: 16, overlap: 0 });
  await guest(people[7], 'support', { key: a, value: false });
  await guest(people[16], 'support', { key: a, value: true });
  await guest(people[15], 'support', { key: a, value: true });
  await admin('split', { key: a, other: b }, 'owner', 409);
  await admin('split', { key: a, other: c });
  await admin('split', { key: a, other: b });
  assert.deepEqual(
    (await items()).map((q) => q.votes),
    [12, 8, 0]
  );
});
test('No hidden text, internal note or private response in guest, stage, related item or split', async (t) => {
  const { call, admin, items, guest } = await fixture(t);
  const one = key(),
    two = key(),
    three = key();
  await guest(one, 'ask', { text: 'Hauptfrage' });
  await guest(two, 'ask', { text: 'VERTRAULICH' });
  const [a, b] = (await items()).map((q) => q.id);
  await admin('bulk', { keys: [a], action: 'public' });
  await admin('link', { key: a, other: b, kind: 'opposite' });
  assert.deepEqual((await guest(one, 'view')).items[0].links, []);
  await admin('link', { key: a, other: b, kind: 'unlink' });
  await admin('answer', {
    key: a,
    reply: 'öffentliche Antwort',
    state: 'clarify',
    due: '2027-01-03',
    assignee: 'ZUSTÄNDIG',
    note: 'INTERN'
  });
  await admin('join', { key: a, other: b, count: 0, overlap: 0 });
  await admin('private', { key: a, source: b, reply: 'GEHEIM' });
  for (const payload of [
    await guest(one, 'view'),
    await guest(three, 'view'),
    await call('owner', 'stage')
  ]) {
    assert.doesNotMatch(
      JSON.stringify(payload),
      /VERTRAULICH|INTERN|GEHEIM|ZUSTÄNDIG|author|voters|assignee/
    );
    assert.equal(payload.items[0].reply, 'öffentliche Antwort');
  }
  assert.equal((await guest(two, 'view')).inbox[0].private, 'GEHEIM');
  await admin('split', { key: a, other: b });
  assert.equal((await guest(two, 'view')).inbox[0].visibility, 'pending');
  assert.equal((await guest(two, 'view')).items.length, 1);
  await admin('bulk', { keys: [b], action: 'public' });
  await admin('link', { key: a, other: b, kind: 'opposite' });
  assert.equal((await guest(one, 'view')).items[0].links[0].kind, 'opposite');
  await admin('bulk', { keys: [b], action: 'hidden' });
  assert.deepEqual((await guest(one, 'view')).items[0].links, []);
});
test('Permissioned handoff, archive, rooms, single ballot per ticket, revocation and expiry settings', async (t) => {
  const { call, admin, guest, items, approve, base } = await fixture(t, true);
  await call(null, 'manage', {}, 401);
  await call('other', 'manage', {}, 403);
  if (!direct) {
    await call('owner', 'list', {}, 403, { origin: 'https://example.test' });
    await call('owner', 'list', {}, 415, { 'x-echo-request': '4' });
    assert.equal((await fetch(base() + '/events')).status, 200);
    assert.equal((await (await fetch(base() + '/api/status')).json()).events, true);
  }
  const settings = { phase: 'live', questions: true, voting: true, automatic: true };
  await admin('grant', { name: 'backup', role: 'presenter', days: 7 });
  await admin('grant', { name: 'editor', role: 'answerer', days: 7 });
  await admin('take', {}, 'editor', 403);
  await admin('settings', settings, 'backup', 403);
  await admin('pass', { name: 'backup' });
  await admin('settings', settings, 'owner', 403);
  await admin('settings', settings, 'backup');
  const stale = (await call('backup', 'manage')).manage.control;
  await admin('take');
  await call('owner', 'settings', { ...settings, control: stale }, 409);
  await admin('revoke', { name: 'backup' });
  await call('backup', 'manage', {}, 403);
  await guest(key(), 'view', {}, 403);
  const {
    passes: [{ ticket, receipt }]
  } = await admin('invite', { n: 1 });
  const request = key();
  await guest(ticket, 'ask', { text: 'Erste Frage', request });
  assert.equal((await guest(ticket, 'ask', { text: 'Erste Frage', request })).duplicate, true);
  await guest(ticket, 'ask', { text: 'Andere Frage', request }, 409);
  const [a] = (await items()).map((q) => q.id);
  const { room } = await admin('room', { title: 'Werkstatt' });
  await guest(ticket, 'support', { room, key: a, value: true }, 409);
  await guest(ticket, 'ask', { room, text: 'Anderer Raum' });
  assert.equal((await guest(ticket, 'view', { room })).items.length, 1);
  await approve();
  await Promise.all([1, 2].map(() => guest(ticket, 'support', { key: a, value: true })));
  assert.equal((await items())[0].votes, 1);
  await admin('poll', { key: a, title: 'Nachfrage', options: ['Ja', 'Nein'] });
  const poll = (await items())[0].poll.id;
  await guest(ticket, 'respond', { key: a, poll, choice: 0 });
  await guest(ticket, 'respond', { key: a, poll, choice: 1 });
  assert.deepEqual((await guest(ticket, 'view')).items[0].poll.counts, [0, 1]);
  await admin('pollClose', { key: a });
  await guest(ticket, 'respond', { key: a, poll, choice: 0 }, 409);
  await admin('settings', { ...settings, phase: 'archive' });
  await guest(ticket, 'ask', { text: 'Zu spät' }, 409);
  await guest(ticket, 'support', { key: a, value: false }, 409);
  await admin(
    'answer',
    { key: a, state: 'done', reply: 'Fertig', note: '', assignee: '', due: '' },
    'editor'
  );
  assert.equal((await guest(ticket, 'view')).items[0].reply, 'Fertig');
  assert.equal((await call('owner', 'metrics')).events[0].done, 1);
  await admin('uninvite', { receipt });
  await guest(ticket, 'view', {}, 403);
  await admin('expire', { days: 1 });
  assert.ok((await call('owner', 'manage')).manage.expires > Date.now());
  await admin('erase');
  await call('owner', 'manage', {}, 404);
});
test('250 questions, 100 simulated voters and a follow-up without a separate plan', async (t) => {
  const { admin, items, guest } = await fixture(t);
  await admin('settings', { phase: 'live', automatic: true, questions: true, voting: true });
  const people = Array.from({ length: 100 }, key);
  for (let i = 0; i < 250; i++) await guest(people[i % people.length], 'ask', { text: 'Thema ' + i });
  const all = await items();
  assert.equal(all.length, 250);
  const k = all[0].id;
  await Promise.all(people.map((visitor) => guest(visitor, 'support', { key: k, value: true })));
  assert.equal((await items())[0].votes, 100);
  await admin('poll', { key: k, title: 'Wie weiter?', options: ['A', 'B'] });
  assert.ok((await items())[0].poll.open);
});
test('Contradictions trigger caution and a topic link preserves separate support', async (t) => {
  const { call, items, guest, admin, approve } = await fixture(t);
  const a = key(),
    b = key();
  await guest(a, 'ask', { text: 'Mehr Präsenz im Büro' });
  await guest(b, 'ask', { text: 'Weniger Präsenz im Büro' });
  await approve();
  const [main, other] = (await items()).map((q) => q.id);
  await guest(a, 'support', { key: main, value: true });
  await guest(a, 'support', { key: other, value: true });
  const summary = await call('owner', 'preview', { key: main, other });
  assert.ok(summary.caution);
  assert.equal(summary.count, 1);
  assert.equal(summary.overlap, 1);
  await admin('link', { key: main, other, kind: 'opposite' });
  await admin('join', { key: main, other, ...summary }, 'owner', 409);
  assert.deepEqual(
    (await guest(b, 'view')).items.map((x) => x.votes),
    [1, 1]
  );
  await admin('link', { key: main, other, kind: 'unlink' });
  await guest(b, 'support', { key: other, value: true });
  await admin('join', { key: main, other, ...summary }, 'owner', 409);
  assert.deepEqual(
    (await items()).map((x) => x.votes),
    [1, 2]
  );
});
test('Independent question and voting windows, clock boundary and moderation override', async (t) => {
  const { admin, guest, items } = await fixture(t);
  const visitor = key();
  const settings = { phase: 'live', questions: true, voting: true, automatic: true };
  const open = { askStart: 0, askEnd: 0, voteStart: 0, voteEnd: 0 };
  const base = Date.now();
  await admin('settings', { ...settings, schedule: { ...open, askStart: base, askEnd: base } }, 'owner', 400);
  await admin('settings', { ...settings, schedule: { ...open, voteStart: '2030' } }, 'owner', 400);
  await admin('settings', { ...settings, schedule: { ...open, voteStart: base + 3600000 } });
  await guest(visitor, 'ask', { text: 'Termin?' });
  const q = (await items())[0].id;
  await guest(visitor, 'support', { key: q, value: true }, 409);
  await admin('settings', { ...settings, schedule: { ...open, askEnd: base - 1000 } });
  await guest(visitor, 'support', { key: q, value: true });
  await guest(visitor, 'ask', { text: 'Noch offen?' }, 409);
  const state = await guest(visitor, 'view');
  assert.equal(state.askOpen, false);
  assert.equal(state.voteOpen, true);
  const { revision, windowState } = state;
  assert.equal((await guest(visitor, 'view', { revision, windowState })).same, true);
  // A client from just before a boundary has the right revision but old access flags.
  assert.equal((await guest(visitor, 'view', { revision, windowState: 3 })).askOpen, false);
  await admin('settings', { ...settings, questions: false, schedule: open });
  await guest(visitor, 'ask', { text: 'Unzulässig' }, 409);
  await admin('settings', {
    ...settings,
    schedule: { ...open, askStart: base + 3600000, voteEnd: base - 1000 }
  });
  await guest(visitor, 'ask', { text: 'Zu früh' }, 409);
  await guest(visitor, 'support', { key: q, value: false }, 409);
  assert.equal((await items())[0].votes, 1);
});

test('Expiry purges only due events and dependent votes on server restart', async (t) => {
  const { call, id, guest, items, approve, restart, dbPath } = await fixture(t);
  await guest(key(), 'ask', { text: 'Temporäre Testfrage' });
  await approve();
  await guest(key(), 'support', { key: (await items())[0].id, value: true });
  const keep = (await call('owner', 'create', { title: 'Zweiter Test', restricted: false })).id;
  const db = new DatabaseSync(dbPath);
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM event5_vote WHERE event=?').get(id).n, 1);
    db.prepare('UPDATE event5 SET expires=? WHERE id=?').run(Date.now() - 1000, id);
    await restart();
    for (const table of ['event5_question', 'event5_vote', 'event5_receipt'])
      assert.equal(db.prepare('SELECT count(*) n FROM ' + table + ' WHERE event=?').get(id).n, 0);
    assert.deepEqual(
      db
        .prepare('SELECT id FROM event5')
        .all()
        .map((row) => row.id),
      [keep]
    );
    await call('owner', 'manage', {}, 404);
  } finally {
    db.close();
  }
});
test('Expired handoff returns leadership, invalidates the old roster and cannot revive on regrant', async (t) => {
  const { call, id, admin, dbPath } = await fixture(t);
  await admin('grant', { name: 'backup', role: 'presenter', days: 2 });
  await admin('pass', { name: 'backup' });
  const old = await call('owner', 'manage');
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare('UPDATE event5_role SET untilTime=? WHERE event=? AND name=?').run(
      Date.now() - 10,
      id,
      'backup'
    );
  } finally {
    db.close();
  }
  await call('backup', 'manage', {}, 403);
  const current = await call('owner', 'manage', { revision: old.revision, windowState: old.windowState });
  assert.equal(current.manage?.leader, 'owner');
  assert.equal(current.manage.lead, true);
  assert.deepEqual(current.manage.roles, []);
  await call('owner', 'room', { title: 'Veraltet', control: old.manage.control }, 409);
  await admin('grant', { name: 'backup', role: 'presenter', days: 2 });
  assert.equal((await call('backup', 'manage')).manage.lead, false);
});

test('Private moderation can detach hidden links, stale guests cannot vote and archive polls stay closed', async (t) => {
  const { call, admin, guest, items, approve } = await fixture(t);
  const person = key();
  for (const text of ['Anker', 'NICHT FREIGEGEBEN', 'Dritte Frage']) await guest(person, 'ask', { text });
  await approve();
  const [a, b, c] = (await items()).map((q) => q.id);
  await admin('link', { key: a, other: b, kind: 'opposite' });
  await admin('poll', { key: b, title: 'NICHT VERÖFFENTLICHEN', options: ['Ja', 'Nein'] });
  const poll = (await items())[1].poll.id;
  await admin('bulk', { keys: [b], action: 'hidden' });
  const view = await guest(key(), 'view');
  assert.deepEqual(view.items[0].links, []);
  assert.doesNotMatch(JSON.stringify(view), /NICHT/);
  assert.doesNotMatch(JSON.stringify(await call('owner', 'stage')), /NICHT/);
  assert.equal((await items())[0].links[0]?.id, b);
  await guest(person, 'support', { key: b, value: true }, 409);
  await guest(person, 'respond', { key: b, poll, choice: 0 }, 409);
  await admin('link', { key: a, other: b, kind: 'unlink' });
  await admin('pollClose', { key: b });
  await admin('join', { key: a, other: c, count: 0, overlap: 0 });
  assert.equal((await items()).length, 2);
  await admin('bulk', { keys: [b], action: 'public' });
  assert.equal((await guest(person, 'view')).items.find((x) => x.id === b).poll.open, false);
});

test('Answer editor cannot publish, pass leadership, revoke access, destroy or schedule deletion', async (t) => {
  const { admin, guest, items, call } = await fixture(t);
  await guest(key(), 'ask', { text: 'In Prüfung' });
  const q = (await items())[0].id;
  await admin('grant', { name: 'editor', role: 'answerer', days: 1 });
  for (const [op, data] of [
    ['bulk', { keys: [q], action: 'public' }],
    ['pass', { name: 'editor' }],
    ['revoke', { name: 'owner' }],
    ['expire', { days: 1 }],
    ['erase', {}],
    ['pin', { key: q }]
  ])
    await admin(op, data, 'editor', 403);
  assert.equal((await guest(key(), 'view')).items.length, 0);
  assert.equal((await call('owner', 'manage')).manage.expires, 0);
});
