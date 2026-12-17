const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const code = fs
  .readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  .split('<script id="echo-qa">')[1]
  .split('</script>')[0];
const { similarity, sortedQA, mergePreview, joinThreads, toneOf } = vm.runInThisContext(
  '(()=>{' + code + '\nreturn {similarity,sortedQA,mergePreview,joinThreads,toneOf}})()'
);
const question = (id, votes) => ({
  id,
  text: 'Frage ' + id,
  name: '',
  author: id,
  authors: new Set([id]),
  liked: new Set(votes),
  sources: [],
  comments: [],
  reply: '',
  status: 'approved',
  pinned: false,
  answered: false
});
test('Repeated merges preserve distinct voters, replies and approved and pending comments', () => {
  const a = question('A', ['B', 'C']),
    b = question('B', ['D', 'C']),
    c = question('C', ['D', 'E']);
  a.reply = 'Antwort A';
  b.reply = 'Antwort B';
  a.answered = true;
  b.comments.push({ text: 'Privat', status: 'pending' });
  c.comments.push({ text: 'Test', status: 'approved' });
  assert.equal(mergePreview(a, b).count, 3);
  assert.equal(mergePreview(a, b).overlap, 1);
  assert(joinThreads(a, b));
  assert(!joinThreads(a, b));
  assert(!joinThreads(a, a));
  assert(!a.answered);
  assert(joinThreads(c, a));
  assert.equal(c.liked.size, 4);
  assert.equal(c.authors.size, 3);
  assert.equal(c.sources.length, 2);
  assert.equal(c.reply, 'Antwort A');
  assert.deepEqual(
    c.comments.map((x) => x.text),
    ['Test', 'Privat', 'Antwort B']
  );
});
test('Pending target remains private and deleted items cannot be merged', () => {
  const a = question('A', []),
    b = question('B', ['A']);
  a.status = 'pending';
  assert(joinThreads(a, b));
  assert.equal(a.status, 'pending');
  b.status = 'hidden';
  assert(!mergePreview(a, b));
});
test('Pinning, open status, votes and recency break ties in that order', () => {
  const p = (order, likes, pinned = false, answered = false) => ({ order, likes, pinned, answered });
  assert.deepEqual(
    [p(1, 8), p(2, 8), p(3, 10, false, true), p(4, 0, true), p(5, 14)]
      .sort(sortedQA)
      .map((x) => x.order),
    [4, 5, 2, 1, 3]
  );
});
test('Word overlap suggests possible duplicates and German sentiment remains a hint', () => {
  assert(similarity('Wann startet der Pilot in Bonn?', 'Wann startet unser Pilot in Bonn?') > 0.6);
  assert(similarity('Planung im März', 'Welche Stadt?') < 0.3);
  assert.equal(toneOf('Nicht gut'), 'negativ');
  assert.equal(toneOf('Vielen Dank, super!'), 'positiv');
});
