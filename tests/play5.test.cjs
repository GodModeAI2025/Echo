const test = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(
  require('node:path').join(__dirname, '..', 'index.html'),
  'utf8'
);
const lib = html.split('<script id="echo-model">')[1].split('</script>')[0];
const { make, validate, accepts, quiz, publicQuestion, correctAnswer, tilePoints5, teamStandings5, views } =
  Function(
    lib +
      '\nreturn {make,validate,accepts,quiz,publicQuestion,correctAnswer,tilePoints5,teamStandings5,views}'
  )();
const image = 'data:image/jpeg;base64,AAAA';
test('Answer keys must be selectable and fit the actual participant fields', () => {
  assert(validate({ ...make('multi'), limit: 1, correct: [0, 1] }));
  assert.equal(validate({ ...make('multi'), limit: 2, correct: [0, 1] }), '');
  assert(validate({ ...make('quiz'), correct: [2, 2] }));
  assert(validate({ ...make('quiz'), correct: [3] }));
  assert(validate({ ...make('written'), solutions: 'x'.repeat(241) }));
  assert.equal(validate({ ...make('written'), solutions: 'x'.repeat(240) }), '');
  assert(validate({ ...make('gaps'), solutions: ['Rom|', 'Paris'] }));
  assert(validate({ ...make('gaps'), solutions: ['Rom', 'x'.repeat(101)] }));
});
test('Pin quiz includes edge hits and sends no target before resolution', () => {
  const q = make('play5:pin');
  assert(quiz(q));
  assert(!quiz(make('pin')));
  q.image = image;
  assert(validate(q));
  q.target = [50, 50, 10, 20];
  assert.equal(validate(q), '');
  const publicSlide = publicQuestion(q);
  assert(!('target' in publicSlide));
  assert(accepts(publicSlide, [45, 60]));
  assert(correctAnswer(q, [45, 60]));
  assert(!correctAnswer(q, [44.999, 60]));
  assert(!accepts(publicSlide, [10, 20, 30]));
  assert(validate({ ...q, target: [20, 20, -2, 10] }));
});
test('Mosaic solutions, original, alt text and future clues are absent from public slide', () => {
  const q = {
    ...make('play5:riddle'),
    solutions: 'Papagei',
    alt: 'Papagei im Flug',
    image,
    hints5: 'Bunt\nFlügel'
  };
  assert(!validate(q));
  const result = JSON.stringify(publicQuestion(q));
  assert(!/Papagei|Flügel|jpeg/.test(result));
  assert(accepts(publicQuestion(q), 'Tukan'));
  assert(correctAnswer(q, ' papagei '));
  assert.deepEqual([1, 4, 9].map(tilePoints5), [9, 6, 1]);
  assert(validate({ ...q, hints5: 'x\n'.repeat(9) }));
  assert(validate({ ...q, bonus: true }));
});
test('Media variants check ordering, media type and source. No source on participant slides.', () => {
  for (const kind of ['audio', 'video']) {
    const q = make('play5:' + kind);
    assert(validate(q));
    q.media5 = 'https://example.test/clip.mp4';
    assert(!validate(q));
    assert(!('media5' in publicQuestion(q)));
    assert(quiz(q));
    assert(correctAnswer(q, 0));
    assert(!correctAnswer(q, 1));
    for (const media5 of [
      'http://example.test/file',
      'https://vimeo.com/123',
      'javascript:alert(1)',
      'data:text/plain;base64,AAAA'
    ])
      assert(validate({ ...q, media5 }));
    assert(validate({ ...q, wait: false }));
    assert(validate({ ...q, cue5: 0 }));
    assert(validate({ ...q, start5: 11, cue5: 10 }));
  }
});
test('Image markup uses approved drawing format and separate composite/gallery views', () => {
  const q = make('play5:overlay');
  assert(validate(q));
  q.image = image;
  assert(!validate(q));
  assert(!quiz(q));
  assert(accepts(q, [[0, 5, 5]]));
  assert(!accepts(q, [[0, 5, 1001]]));
  assert.deepEqual(views(q), ['overlay', 'gallery']);
  assert(
    validate({
      ...make('survey'),
      parts: [{ ...make('play5:pin'), image, target: [50, 50, 10, 10] }]
    })
  );
});
test('Team score averages each frozen roster separately, preserving previous scores when people join', () => {
  const rounds = [
    { sizes: [2, 1, 0], totals: [1, 1, 0], max: 1 },
    { sizes: [2, 2, 0], totals: [2, 0, 0], max: 1 }
  ];
  assert.deepEqual(teamStandings5(rounds, ['A', 'B', 'C']), [
    { name: 'A', points: 1.5, possible: 2 },
    { name: 'B', points: 1, possible: 2 }
  ]);
});

const { challenge5, newQuest5, questView5 } = Function(lib + '\nreturn {challenge5,newQuest5,questView5}')();
test('Escape Room unlocks clues sequentially. Public progress never contains the next clue or solution.', () => {
  const q = make('play5:escape'),
    progress = newQuest5(q);
  assert(!validate(q));
  assert(!JSON.stringify(publicQuestion(q)).includes('Verdopple'));
  assert(!challenge5(q, progress, 1, '18'));
  assert(challenge5(q, progress, 0, '123'));
  assert(!JSON.stringify(questView5(q, progress)).includes('Verdopple'));
  assert(challenge5(q, progress, 0, '947'));
  assert(!challenge5(q, progress, 0, '947'));
  const step = questView5(q, progress);
  assert(step.steps[0].done && !step.steps[2].clue && step.steps[1].clue);
  assert(challenge5(q, progress, 1, '18'));
  assert(challenge5(q, progress, 2, 'neuN'));
  assert(correctAnswer(q, progress.values));
});
test('Treasure hunt permits any visit order and only one valid chest per island', () => {
  const q = make('play5:treasure'),
    progress = newQuest5(q);
  assert(!validate(q));
  assert(!challenge5(q, progress, 5, 'Atlantik'));
  assert(!challenge5(q, progress, 2, 'Meer'));
  assert(challenge5(q, progress, 2, 'Pazifik'));
  assert(!challenge5(q, progress, 2, 'Atlantik'));
  assert(challenge5(q, progress, 0, 'Osten'));
  const s = questView5(q, progress);
  assert.equal(s.steps[0].hit, true);
  assert.equal(s.steps[2].hit, false);
  assert.equal(s.steps[2].done, true);
  assert.equal(s.steps[1].choices.length, 3);
  assert(validate({ ...q, solutions: ['invalid', ...q.solutions.slice(1)] }));
});
