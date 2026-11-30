import { test, expect } from 'vitest';
import * as store from '../src/lib/store';
import type { State } from '../src/lib/types';

test('grade moves questions through Leitner boxes and a miss resets to box 0', () => {
  let s = store.defaults();
  s = store.grade(s, 'q1', true, 100);
  expect(s.q.q1).toEqual([1, 101, 1, 0]);
  s = store.grade(s, 'q1', true, 101);
  expect(s.q.q1).toEqual([2, 104, 2, 0]);
  s = store.grade(s, 'q1', false, 104);
  expect(s.q.q1).toEqual([0, 104, 3, 1]);
  for (let i = 0; i < 9; i++) s = store.grade(s, 'q1', true, 200 + i);
  expect(s.q.q1[0]).toBe(5);
  expect(s.days[104]).toBe(1);
  expect(Object.values(s.days).reduce((a, b) => a + b)).toBe(12);
});

test('grade does not mutate the previous state (React relies on it)', () => {
  const s = store.defaults();
  const t = store.grade(s, 'x', true, 1);
  expect(s.q).toEqual({});
  expect(t).not.toBe(s);
});

test('stats, mistakes and due agree with the boxes', () => {
  let s = store.defaults();
  const qs = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  s = store.grade(s, 'a', false, 10);
  s = store.grade(s, 'b', true, 10);
  for (let i = 0; i < 3; i++) s = store.grade(s, 'c', true, 10);
  expect(store.stats(s, qs, 11)).toEqual({ total: 4, seen: 3, known: 2, mastered: 1, due: 2, mistakes: 1 });
  expect(store.mistakes(s, qs).map((q) => q.id)).toEqual(['a']);
  expect(store.due(s, qs, 11).map((q) => q.id)).toEqual(['a', 'b']);
});

test('sanitize drops corrupt entries and unknown values', () => {
  const st = store.sanitize({ v: 1, lang: 'xx', trans: 'always', q: { ok: [1, 2, 3, 0], bad: [9, 1, 1, 1], worse: 'x' }, exams: [{}, 5], subs: { '1.1': { best: 50, last: 40, n: 2, at: 1 }, x: {} } });
  expect(st.lang).toBe('ru');
  expect(st.trans).toBe('always');
  expect(Object.keys(st.q)).toEqual(['ok']);
  expect(st.exams).toEqual([]);
  expect(Object.keys(st.subs)).toEqual(['1.1']);
  expect(store.sanitize(null).v).toBe(1);
  expect(store.sanitize({ v: 2 }).lang).toBe('ru');
});

test('backup code round-trips, including Cyrillic, and rejects junk', () => {
  let s: State = { ...store.defaults(), lang: 'both' };
  s = store.grade(s, '2-15', false, 50);
  s = store.recordExam(s, { at: 1, errors: 2, total: 30, secs: 600, passed: true, wrong: ['2-15'] });
  const code = store.exportCode(s);
  expect(code).toMatch(/^PB1:/);
  expect(store.importCode(code)).toEqual(store.sanitize(JSON.parse(JSON.stringify(s))));
  expect(store.importCode('hello')).toBeNull();
  expect(store.importCode('PB1:!!!')).toBeNull();
});

test('streak counts consecutive active days ending today or yesterday', () => {
  const s = { ...store.defaults(), days: { 8: 3, 9: 1, 10: 4 } };
  expect(store.streak(s, 10)).toBe(3);
  expect(store.streak(s, 11)).toBe(3);
  expect(store.streak(s, 12)).toBe(0);
});
