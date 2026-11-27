'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { PB } = require('./_load');

const fake = (ch, n) => Array.from({ length: n }, (_, i) => ({ id: `${ch}-${i}`, ch, sub: `${ch}.1`, it: 'x', a: i % 2 === 0 }));

test('exam draw has 30 distinct questions covering every chapter that has questions', () => {
  const saved = { ...PB.questions };
  try {
    for (const c of PB.chapters) PB.questions[c.id] = fake(c.id, 40 + c.id);
    for (let seed = 1; seed <= 50; seed++) {
      const items = PB.pickForExam(PB.rng(seed));
      assert.equal(items.length, PB.EXAM.questions);
      assert.equal(new Set(items.map((q) => q.id)).size, items.length);
      assert.equal(new Set(items.map((q) => q.ch)).size, PB.chapters.length);
    }
  } finally {
    for (const k of Object.keys(PB.questions)) delete PB.questions[k];
    Object.assign(PB.questions, saved);
  }
});

test('scoreExam passes at 3 errors and fails at 4; unanswered counts as an error', () => {
  const qs = fake(1, 30);
  const answers = Object.fromEntries(qs.map((q) => [q.id, q.a]));
  delete answers[qs[0].id];
  answers[qs[1].id] = !qs[1].a;
  answers[qs[2].id] = !qs[2].a;
  assert.equal(PB.scoreExam(qs, answers).errors, 3);
  assert.equal(PB.scoreExam(qs, answers).passed, true);
  answers[qs[3].id] = !qs[3].a;
  assert.equal(PB.scoreExam(qs, answers).passed, false);
});

test('tests put last-wrong and unseen questions before mastered ones', () => {
  const pool = fake(3, 50);
  const s = PB.store.defaults();
  for (const q of pool.slice(0, 40)) for (let i = 0; i < 3; i++) PB.store.grade(s, q.id, true, 1);
  PB.store.grade(s, pool[0].id, false, 2);
  const picked = PB.pickForTest(s, pool, 11, PB.rng(7)).map((q) => q.id).sort();
  const expected = [pool[0], ...pool.slice(40)].map((q) => q.id).sort();
  assert.deepEqual(picked, expected);
});

test('trap words are highlighted as whole words only', () => {
  assert.equal(PB.markTraps('È sempre vietato'), 'È <mark>sempre</mark> vietato');
  assert.equal(PB.markTraps('Non deve mai'), '<mark>Non</mark> deve <mark>mai</mark>');
  assert.equal(PB.markTraps('il nonno e la sempreverde'), 'il nonno e la sempreverde');
  assert.equal(PB.markTraps('in ogni caso'), '<mark>in ogni caso</mark>');
});
