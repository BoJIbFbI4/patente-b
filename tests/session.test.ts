import { test, expect } from 'vitest';
import { rng } from '../src/lib/core';
import * as store from '../src/lib/store';
import { EXAM, pickForExam, pickForTest, scoreExam, splitTraps } from '../src/lib/session';
import type { Question } from '../src/lib/types';

const fake = (ch: number, n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${ch}-${i}`, ch, sub: `${ch}.1`, it: 'x', ru: 'х', a: i % 2 === 0, fig: null, quesito: 1 }));

test('exam draw has 30 distinct questions covering every chapter', () => {
  const byCh = Array.from({ length: 25 }, (_, i) => fake(i + 1, 40 + i));
  for (let seed = 1; seed <= 50; seed++) {
    const items = pickForExam(byCh, rng(seed));
    expect(items).toHaveLength(EXAM.questions);
    expect(new Set(items.map((q) => q.id)).size).toBe(items.length);
    expect(new Set(items.map((q) => q.ch)).size).toBe(25);
  }
});

test('scoreExam passes at 3 errors and fails at 4; unanswered counts as an error', () => {
  const qs = fake(1, 30);
  const answers: Record<string, boolean> = Object.fromEntries(qs.map((q) => [q.id, q.a]));
  delete answers[qs[0].id];
  answers[qs[1].id] = !qs[1].a;
  answers[qs[2].id] = !qs[2].a;
  expect(scoreExam(qs, answers)).toMatchObject({ errors: 3, passed: true });
  answers[qs[3].id] = !qs[3].a;
  expect(scoreExam(qs, answers).passed).toBe(false);
});

test('tests put last-wrong and unseen questions before mastered ones', () => {
  const pool = fake(3, 50);
  let s = store.defaults();
  for (const q of pool.slice(0, 40)) for (let i = 0; i < 3; i++) s = store.grade(s, q.id, true, 1);
  s = store.grade(s, pool[0].id, false, 2);
  const picked = pickForTest(s, pool, 11, rng(7)).map((q) => q.id).sort();
  expect(picked).toEqual([pool[0], ...pool.slice(40)].map((q) => q.id).sort());
});

test('trap words are split out as whole words only', () => {
  const traps = (s: string) => splitTraps(s).filter((p) => p.trap).map((p) => p.t);
  expect(traps('È sempre vietato')).toEqual(['sempre']);
  expect(traps('Non deve mai')).toEqual(['Non', 'mai']);
  expect(traps('il nonno e la sempreverde')).toEqual([]);
  expect(traps('in ogni caso')).toEqual(['in ogni caso']);
  expect(splitTraps('È sempre vietato').map((p) => p.t).join('')).toBe('È sempre vietato');
});
