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

import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const model = html.split('<script id="echo-model">')[1].split('</script>')[0];
const { make, validate, accepts, outcome, results, publicQuestion, clarification5, follows, recall } =
  Function(
    model + '\nreturn {make,validate,accepts,outcome,results,publicQuestion,clarification5,follows,recall}'
  )();
test('Brief free text gets an optional localized clarification, stale answers are rejected', () => {
  for (const kind of ['short', 'open']) {
    const source = { ...make(kind), required: false };
    const follow = clarification5(0);
    const q = { ...make('survey'), flow: true, parts: [source, follow] };
    const a = kind === 'open' ? ['Zu kompliziert!'] : 'Zu kompliziert!';
    const b =
      kind === 'open' ? ['Ich brauche', 'ein konkretes Beispiel.'] : 'Ich brauche ein konkretes Beispiel.';
    assert.equal(validate(q), '');
    assert(follows(q, follow, [a]));
    assert.match(recall(q, follow.en.title, [a]), /You wrote “Zu kompliziert!”/);
    assert(accepts(q, [a, null]));
    assert(accepts(q, [a, 'Beim Anmelden']));
    assert(!accepts(q, [b, 'Beim Anmelden']));
    assert(accepts(q, [b, null]));
    assert(!follows(q, follow, [null]));
    follow.when.value = '1';
    assert(!follows(q, follow, [a]));
    follow.when.value = '0';
    assert(validate(q));
  }
});
test('Endings use language-specific text and permit a link without an extra label', () => {
  const q = { ...make('form'), flow: true, end: 'Danke {{1}}' };
  const first = q.parts[0];
  first.en = { end: 'Thank you' };
  first.endLink = 'https://example.test/feedback';
  const values = ['Sam', 'sam@example.test'];
  assert.equal(outcome(q, values).url, first.endLink);
  assert.equal(outcome(q, values).text, 'Danke Sam');
  assert.equal(outcome(q, values, true).text, 'Thank you');
  q.en = { end: 'Thanks {{3}}' };
  assert.match(validate(q), /vorhandene Felder/);
  q.en.end = 'Thanks {{1}}';
  assert.equal(validate(q), '');
});
test('NPS, searchable list and matrix validate complete rows and aggregate multiple choices', () => {
  const score = make('nps'),
    matrix = make('checkmatrix'),
    list = make('dropdown');
  for (const s of [score, matrix, list]) assert.equal(validate(s), '');
  assert.equal(results(score, [0, 6, 7, 8, 9, 10, 9, 10]).nps, 25);
  assert.equal(results(score, []).nps, null);
  assert.equal(accepts(score, 10), true);
  for (const v of [-1, 11, 1.1, '2']) assert(!accepts(score, v));
  assert(accepts(list, 2));
  assert(!accepts(list, 4));
  const ok = [[1, 0], [2], [1]];
  assert(accepts(matrix, ok));
  assert(!accepts(matrix, [[1, 1], [2], [1]]));
  assert(!accepts(matrix, [[1], [2], []]));
  assert(!accepts(matrix, [[1], [5], [2]]));
  assert.equal(results(matrix, [ok]).matrix[0].columns[0].value, 1);
});
test('Combined rules, answer subset, language and score use original IDs', () => {
  const q = make('survey'),
    one = make('multi'),
    rank = make('rank'),
    a = make('nps'),
    b = make('rating'),
    part = make('short');
  Object.assign(rank, { opts: one.opts.slice(), prior: 0 });
  a.score = b.score = true;
  part.when = { from: 2, op: 'lt', value: '7', join: 'or', second: { from: 3, op: 'lt', value: '3' } };
  Object.assign(q, {
    flow: true,
    parts: [one, rank, a, b, part],
    pass: 9,
    success: 'Gut {{sum}}',
    below: 'Üben',
    bilingual: true,
    en: { success: 'Okay {{sum}}' }
  });
  assert.equal(validate(q), '');
  const publicQ = publicQuestion(q);
  const a1 = [[0, 2], [2, 0], 5, 4, 'Test'];
  assert(accepts(publicQ, a1));
  assert(!accepts(publicQ, [[0], [2], 5, 4, 'Test']));
  assert(!accepts(publicQ, [[0, 2], [2, 0], 7, 4, 'Test']));
  assert.equal(outcome(q, a1, true).text, 'Okay 9');
  assert.equal(outcome(q, a1).text, 'Gut 9');
  part.when.join = 'and';
  assert(!accepts(q, a1));
  assert(accepts(q, [[0], [0], 5, 4, null]));
  part.when.second.from = 4;
  assert(validate(q));
});
test('Hosted quizzes keep answers server-side; invitations restrict attempts across tabs', async (t) => {
  const call = await serverFixture(t);
  const { id: space } = await call('owner', 'create', { title: 'Üben' });
  await call('owner', 'add', { space, name: 'guest' });
  const slides = ['quiz', 'written', 'pairs', 'sequence', 'categories', 'gaps'].map((k) => make(k));
  const answers = slides.map((q) =>
    q.kind === 'quiz'
      ? q.correct
      : q.kind === 'written'
        ? 'Rom'
        : q.kind === 'gaps'
          ? q.solutions.map((s) => s.split('|')[0])
          : q.solution
  );
  const { id } = await call('owner', 'publish', {
    space,
    title: 'Üben',
    slides,
    graded: true,
    attempts: 2,
    tickets: 2
  });
  await call(null, 'read', { id }, 403);
  await call('guest', 'tickets', { space, id }, 403);
  const { codes } = await call('owner', 'tickets', { space, id });
  assert.equal(new Set(codes).size, 2);
  const ticket = codes[0];
  const data = await call(null, 'read', { id, ticket });
  for (const s of data.slides) assert(!['solution', 'solutions', 'target', 'correct'].some((k) => k in s));
  const submit = (status = 200) =>
    call(null, 'submit', { id, ticket, visitor: token().slice(0, 32), answers }, status);
  const a = await submit();
  // The other tab still has the initial view. It must not consume the final attempt.
  await call(null, 'submit', { id, ticket, visitor: token().slice(0, 32), answers, used: data.used }, 409);
  const next = await call(null, 'read', { id, ticket });
  assert.equal(next.used, 1);
  const b = await call(null, 'submit', {
    id,
    ticket,
    visitor: token().slice(0, 32),
    answers,
    used: next.used
  });
  assert.equal(a.grade.score, a.grade.possible);
  assert(a.grade.items.every((x) => !Object.hasOwn(x, 'solution')));
  assert(b.grade.items.every((x) => x.solution));
  assert.equal(b.grade.attempt, 2);
  await submit(422);
  const finished = await call(null, 'read', { id, ticket });
  assert(finished.closed);
  assert.equal(finished.slides, undefined);
  assert.equal((await call(null, 'read', { id, ticket: codes[1] })).used, 0);
  const loaded = await call('owner', 'load', { id, space });
  assert.equal(loaded.answers.length, 1);
  assert.equal(loaded.answers[0].grade.score, b.grade.score);
});
test('Explicit partial submission is replaced; threshold webhook has no answer data and quotas serialize', async (t) => {
  const delivered = [];
  const call = await serverFixture(t, {
    hook: 'https://example.test/receipt',
    hookSecret: token(),
    hookUser: 'owner',
    transport: async (_, init) => {
      delivered.push(JSON.parse(init.body));
      return { ok: true };
    }
  });
  const { id: space } = await call('owner', 'create', { title: 'Feedback' });
  const { id } = await call('owner', 'publish', {
    space,
    title: 'Umfrage',
    slides: [make('nps'), make('open')]
  });
  const visitor = token().slice(0, 32);
  await call(null, 'partial', { id, visitor, answers: [0] }, 403);
  const policy = { space, id, partial: true, quota: 2, deadline: 0, note: 'Danke!' };
  await call('owner', 'surveyPolicy', policy);
  await call('owner', 'surveyAlert', { space, id, slide: 0, threshold: 4 });
  await call(null, 'partial', { id, visitor, answers: [10] });
  assert.equal((await call('owner', 'load', { space, id })).partials.length, 1);
  const answers = [2, ['Nur intern']];
  await call(null, 'submit', { id, visitor, answers });
  const loaded = await call('owner', 'load', { space, id });
  assert.equal(loaded.partials.length, 0);
  assert.equal((await call(null, 'read', { id, visitor })).partial, false);
  assert.deepEqual(delivered, [{ type: 'survey.threshold', survey: id, question: 1, matches: 1 }]);
  await call(null, 'partial', { id, visitor, answers: [5] }, 409);
  await call(null, 'submit', { id, visitor: 'a'.repeat(32), answers });
  await call(null, 'submit', { id, visitor: 'b'.repeat(32), answers }, 410);
  assert.equal((await call(null, 'read', { id })).note, policy.note);
  assert.equal((await call('owner', 'load', { space, id })).answers.length, 2);
  await call('owner', 'toggle', { id, space }, 410);
  await call('owner', 'surveyPolicy', { ...policy, quota: 0 });
  await call('owner', 'toggle', { id, space });
  await call('owner', 'surveyPolicy', { ...policy, quota: 0, deadline: Date.now() - 1 });
  assert.equal((await call(null, 'read', { id })).closed, true);
});
