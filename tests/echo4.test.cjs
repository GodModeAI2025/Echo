const test = require('node:test'),
  assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(
  require('node:path').join(__dirname, '..', 'index.html'),
  'utf8'
);
const lib = (name, exports) =>
  Function(
    html.split('<script id="echo-' + name + '">')[1].split('</script>')[0] +
      '\nreturn {' +
      exports +
      '}'
  )();
const {
  make,
  validate,
  accepts,
  publicQuestion,
  correctAnswer,
  correctParts,
  results,
  feedbackPlan,
  outcome,
  recall,
  funnel,
  views,
  groups
} = lib(
  'model',
  'make,validate,accepts,publicQuestion,correctAnswer,correctParts,results,feedbackPlan,outcome,recall,funnel,views,groups'
);
const { joinThreads, splitGroup, laterLikes, removeSupport } = lib(
  'qa',
  'joinThreads,splitGroup,laterLikes,removeSupport'
);
function question(id, votes = []) {
  return {
    id,
    text: id,
    authors: new Set([id]),
    liked: new Set(votes),
    sources: [],
    comments: [],
    reply: '',
    status: 'approved',
    pinned: false,
    answered: false
  };
}
test('Undo 12 + 9 with five overlaps, including new votes, withdrawal and nested splits', () => {
  const a = question('A', [...Array(12).keys()]),
    b = question(
      'B',
      Array.from({ length: 9 }, (_, i) => i + 7)
    ),
    c = question('C', [10, 18]);
  a.reply = 'Antwort A';
  b.reply = 'Antwort B';
  b.comments.push({ text: 'Test', status: 'pending' });
  assert(joinThreads(a, b));
  assert.equal(a.liked.size, 16);
  assert(splitGroup(a, b));
  assert.equal(a.liked.size, 12);
  assert.equal(b.liked.size, 9);
  assert(joinThreads(a, b));
  a.liked.add(77);
  assert.deepEqual(laterLikes(a), [77]);
  a.comments[0].status = 'hidden';
  a.comments.push({ text: 'Nachtrag', status: 'approved' });
  assert(joinThreads(c, a));
  assert(!splitGroup(c, b));
  removeSupport(c, 10);
  assert(splitGroup(c, a));
  assert(splitGroup(a, b));
  assert.equal(a.liked.size, 12);
  assert.equal(b.liked.size, 8);
  assert(a.liked.has(77));
  assert(!b.liked.has(77));
  assert(!c.liked.has(10));
  assert(!a.liked.has(10));
  assert(!b.liked.has(10));
  assert.equal(a.reply, 'Antwort A');
  assert.equal(b.reply, 'Antwort B');
  assert.equal(a.comments[0].text, 'Nachtrag');
  assert.equal(b.comments[0].status, 'hidden');
  assert.equal(a.authors.size, 1);
  assert(!splitGroup(a, b));
});
test('Restoring an unapproved question never publishes it', () => {
  const a = question('A'),
    b = question('B');
  b.status = 'pending';
  assert(joinThreads(a, b));
  assert(splitGroup(a, b));
  assert.equal(b.status, 'pending');
});
test('34 formats and 77 layouts, private solutions and partial credit', () => {
  const kinds = groups.flatMap(([, s]) => s.split(' '));
  assert.equal(
    kinds.reduce((s, k) => s + views(make(k)).length, 0),
    77
  );
  for (const k of ['pairs', 'sequence', 'categories', 'gaps']) {
    const q = make(k),
      v = q.solution || ['Roma', ' PARIS '];
    const pub = publicQuestion(q);
    assert(!('solution' in pub || 'solutions' in pub));
    assert(accepts(pub, v));
    assert(correctAnswer(q, v));
    assert(!accepts(pub, v.slice(1)));
    assert(!accepts(pub, Array(v.length).fill(null)));
    const swapped = [...v];
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    assert.equal(correctParts(q, swapped).filter(Boolean).length, v.length - 2);
    assert(!correctAnswer(q, swapped));
  }
  assert(!accepts(make('pairs'), [1, 1, 1]));
  assert(accepts(make('matching'), [1, 1, 1]));
  assert(!accepts(make('sequence'), [0, 1, 2, -1]));
  assert(validate({ ...make('gaps'), solutions: ['Only'] }));
});
test('Switching branches rejects stale answers and skips required fields outside path', () => {
  const q = feedbackPlan();
  assert(!validate(q));
  for (const [x, v, finish] of [
    [1, 'Hindernis', 'Hinweis'],
    [3, 'Verbessern', 'Anregung'],
    [5, 'Positiv', 'Beispiel']
  ]) {
    const a = [x, null, null, null];
    a[(x + 1) / 2] = v;
    assert(accepts(q, a));
    assert(outcome(q, a).text.includes(finish));
  }
  assert.equal(recall(q, 'Wert {{1}}', [4]), 'Wert 4');
  assert(!accepts(q, [5, 'falsch', null, 'ok']));
  assert(!accepts(q, [3, null, null, null]));
  q.parts[2].when.from = 2;
  assert(validate(q));
  q.parts[2].when.from = 0;
  q.parts[1].endLink = 'javascript:alert(1)';
  assert(validate(q));
});
test('Progress reports distinguish conditional omissions from exits and submitted paths', () => {
  const q = feedbackPlan(),
    visits = new Map([
      ['a', { seen: [0, 1], forward: [0, 1], last: 1 }],
      ['b', { seen: [0, 3], forward: [0], last: 3 }]
    ]);
  const f = funnel(q, visits, new Map([['a', [2, 'Vertraulich', null, null]]]));
  assert.equal(f[3].bedingtAusgelassen, 1);
  assert.equal(f[3].ohneAbschluss, 1);
  assert.equal(f[0].gesehen, 2);
  assert.equal(f[1].gesendet, 1);
  assert(!JSON.stringify(f).includes('Vertraulich'));
});
test('Illegal bracket winners and oversized drawings are rejected', () => {
  const t = make('tournament'),
    s = make('sketch');
  assert(accepts(t, [1, 3, 3]));
  assert(!accepts(t, [1, 3, 0]));
  assert(!accepts(t, [1, 3]));
  assert.equal(results(t, [[1, 3, 3]]).rows[3].value, 1);
  assert(accepts(s, [[1, 20, 30, 200, 40]]));
  assert(!accepts(s, [[5, 1, 2]]));
  assert(!accepts(s, [[1, 2, 1001]]));
  assert(!accepts(s, [Array(10003).fill(1)]));
});
