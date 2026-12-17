const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const model = html.split('<script id="echo-model">')[1].split('</script>')[0];
const { make, validate, accepts, results, publicQuestion, correctAnswer, groups, views } =
  vm.runInThisContext(
    '(()=>{' +
      model +
      '\nreturn {make,validate,accepts,results,publicQuestion,correctAnswer,groups,views}})()'
  );
const kinds = groups.flatMap(([, s]) => s.split(' '));
test('gallery covers 23 formats and usable layout defaults', () => {
  assert.equal(new Set(kinds).size, 23);
  for (const k of kinds) {
    const q = make(k);
    if (['pin', 'image'].includes(k)) q.image = 'fixture';
    if (k === 'video') q.url = 'https://example.test/movie.mp4';
    assert.equal(validate(q), '', k);
    assert(views(q).includes(q.view));
    assert.doesNotThrow(() => results(q, []));
  }
});
test('classic and rating limits, distributions and optional scale rows', () => {
  const q = make('classic');
  for (const v of [0, 6, NaN, '2', 2.2, [], null, {}, false]) assert(!accepts(q, v));
  const r = results(q, [1, 5, 5, 3]);
  assert.equal(r.mean, 3.5);
  assert.deepEqual(
    r.rows.map((x) => x.value),
    [1, 0, 1, 0, 2]
  );
  assert.equal(results(q, []).mean, null);
  assert(accepts({ ...make('rating'), min: 0, max: 10 }, 0));
  const s = { ...make('scales'), skip: true };
  assert(accepts(s, [null, 2, 4]));
  assert(!accepts(s, [null, null, null]));
  assert.equal(
    results(s, [
      [1, 3, null],
      [3, 5, null]
    ]).mean,
    3
  );
});
test('selection limits, rankings and exactly 100 points', () => {
  const m = { ...make('multi'), limit: 2 };
  for (const a of [[1, 1], [0, 1, 2], [-1], [3], [0.2], [], null]) assert(!accepts(m, a));
  assert(accepts(m, [1, 2]));
  assert.deepEqual(
    results(m, [
      [1, 2],
      [0, 1]
    ]).rows.map((x) => x.value),
    [1, 2, 1]
  );
  const rank = results(make('rank'), [[2, 1], [2, 0], [1]]).rows;
  assert.deepEqual(
    rank.map((a) => [a.label, a.value, a.first]),
    [
      ['Kosten', 6, 2],
      ['Tempo', 5, 1],
      ['Qualität', 2, 0]
    ]
  );
  const p = make('points');
  assert(accepts(p, [0, 100, 0]));
  for (const v of [[99, 0, 0], [0, 0, 101], [70, 31, -1], [49.5, 50.5, 0], [100]])
    assert(!accepts(p, v));
  assert.deepEqual(
    results(p, [
      [10, 40, 50],
      [30, 20, 50]
    ]).rows.map((r) => r.value),
    [20, 30, 50]
  );
});
test('word variants and free-text limits', () => {
  const q = make('cloud');
  assert(!accepts(q, ['A', ' a ']));
  assert(!accepts(q, [' '.repeat(2)]));
  assert.deepEqual(results(q, [['Echo'], ['echo', 'Licht']]).rows, [
    { label: 'Echo', value: 2 },
    { label: 'Licht', value: 1 }
  ]);
  for (const k of ['open', 'ideas', 'qa']) {
    assert(accepts(make(k), ['Frage']));
    assert(!accepts(make(k), ['x'.repeat(501)]));
  }
});
test('two axes, estimate statistics and pin target', () => {
  const q = make('grid'),
    a = [
      [1, 4],
      [2, 3],
      [5, 7]
    ];
  assert(accepts(q, a));
  assert(!accepts(q, [[0, 0]]));
  assert(!accepts(q, [[11, 0], ...a.slice(1)]));
  assert.deepEqual(
    results(q, [
      a,
      [
        [1, 2],
        [0, 1],
        [3, 5]
      ]
    ]).items[1].mean,
    [1, 2]
  );
  const pin = { ...make('pin'), target: [50, 40, 20, 30] };
  assert(correctAnswer(pin, [40, 55]));
  assert(!correctAnswer(pin, [39, 40]));
  assert(!accepts(pin, [100, 101]));
  assert.equal(results(make('guess'), [9, 1, 8, 2]).median, 5);
  assert(!accepts(make('guess'), Infinity));
});
test('forms, required vs skipped answers and survey summaries', () => {
  const f = make('form');
  assert(accepts(f, ['Test', 'a@example.test']));
  assert(!accepts(f, ['Test', 'no']));
  assert(!accepts(f, ['Test', null]));
  const s = make('survey');
  assert(accepts(s, [4, null]));
  assert(!accepts(s, [null, null]));
  const r = results(s, [
    [4, null],
    [5, ['Info']]
  ]);
  assert.equal(r.parts[0].result.mean, 4.5);
  assert.equal(r.parts[1].count, 1);
  assert(!accepts(make('date'), '2026-02-29'));
  assert(accepts(make('date'), '2024-02-29'));
});
test('quiz single, complete set and typed variants', () => {
  const q = { ...make('quiz'), correct: [0, 1] };
  assert(!accepts(q, 1));
  assert(accepts(q, [1]));
  assert(!correctAnswer(q, [1]));
  assert(!accepts(q, [1, 1]));
  assert(correctAnswer(q, [1, 0]));
  assert(!correctAnswer(q, [1, 0, 2]));
  q.exact = false;
  assert(accepts(q, 0));
  assert(correctAnswer(q, 0));
  assert(!correctAnswer(q, 2));
  assert(correctAnswer(make('written'), ' roma  '));
  assert(!correctAnswer(make('written'), 'Paris'));
});
test('no answer keys or pin targets in outgoing slide data, including nested fields', () => {
  const q = make('survey');
  q.parts = ['quiz', 'written', 'pin', 'guess', 'choice'].map((k) => make(k));
  const sent = publicQuestion(q);
  for (const p of sent.parts)
    for (const key of ['solutions', 'solution', 'target', 'correct']) assert(!(key in p));
  assert.deepEqual(q.parts[0].correct, [1]);
});
test('editor rejects invalid scales, answers, and unsafe media addresses', () => {
  for (const bad of [
    { ...make('rating'), max: 99 },
    { ...make('choice'), opts: ['x', 'X'] },
    { ...make('written'), solutions: '' },
    { ...make('video'), url: 'javascript:alert(1)' },
    { ...make('quiz'), correct: [] },
    { ...make('pin') },
    { ...make('guess'), solution: -1 }
  ])
    assert(validate(bad));
});
