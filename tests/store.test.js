'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { PB } = require('./_load');

test('grade moves questions through Leitner boxes and a miss resets to box 0', () => {
  const s = PB.store.defaults();
  PB.store.grade(s, 'q1', true, 100);
  assert.deepEqual(s.q.q1, [1, 101, 1, 0]);
  PB.store.grade(s, 'q1', true, 101);
  assert.deepEqual(s.q.q1, [2, 104, 2, 0]);
  PB.store.grade(s, 'q1', false, 104);
  assert.deepEqual(s.q.q1, [0, 104, 3, 1]);
  for (let i = 0; i < 9; i++) PB.store.grade(s, 'q1', true, 200 + i);
  assert.equal(s.q.q1[0], 5);
  assert.equal(s.days[104], 1);
  assert.equal(Object.values(s.days).reduce((a, b) => a + b), 12);
});

test('stats, mistakes and due agree with the boxes', () => {
  const s = PB.store.defaults();
  const qs = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  PB.store.grade(s, 'a', false, 10);
  PB.store.grade(s, 'b', true, 10);
  for (let i = 0; i < 3; i++) PB.store.grade(s, 'c', true, 10);
  const st = PB.store.stats(s, qs, 11);
  assert.deepEqual(st, { total: 4, seen: 3, known: 2, mastered: 1, due: 2, mistakes: 1 });
  assert.deepEqual(PB.store.mistakes(s, qs).map((q) => q.id), ['a']);
  assert.deepEqual(PB.store.due(s, qs, 11).map((q) => q.id), ['a', 'b']);
});

test('sanitize drops corrupt entries and unknown values', () => {
  const st = PB.sanitize({ v: 1, lang: 'xx', trans: 'always', q: { ok: [1, 2, 3, 0], bad: [9, 1, 1, 1], worse: 'x' }, exams: [{}, 5], subs: { '1.1': { best: 50, last: 40, n: 2, at: 1 }, x: {} } });
  assert.equal(st.lang, 'ru');
  assert.equal(st.trans, 'always');
  assert.deepEqual(Object.keys(st.q), ['ok']);
  assert.deepEqual(st.exams, []);
  assert.deepEqual(Object.keys(st.subs), ['1.1']);
  assert.equal(PB.sanitize(null).v, 1);
  assert.equal(PB.sanitize({ v: 2 }).lang, 'ru');
});

test('backup code round-trips, including Cyrillic, and rejects junk', () => {
  const s = PB.store.defaults();
  s.lang = 'both';
  PB.store.grade(s, '2-15', false, 50);
  PB.store.recordExam(s, { at: 1, errors: 2, total: 30, secs: 600, passed: true, wrong: ['2-15'] });
  const code = PB.store.exportCode(s);
  assert.match(code, /^PB1:/);
  assert.deepEqual(PB.store.importCode(code), PB.sanitize(JSON.parse(JSON.stringify(s))));
  assert.equal(PB.store.importCode('hello'), null);
  assert.equal(PB.store.importCode('PB1:!!!'), null);
});

test('streak counts consecutive active days ending today or yesterday', () => {
  const s = PB.store.defaults();
  s.days = { 8: 3, 9: 1, 10: 4 };
  assert.equal(PB.store.streak(s, 10), 3);
  assert.equal(PB.store.streak(s, 11), 3);
  assert.equal(PB.store.streak(s, 12), 0);
});
