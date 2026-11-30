import type { Rng } from './core';
import type { Question, State } from './types';

export const EXAM = { questions: 30, minutes: 20, maxErrors: 3 };
export const QUIZ_LEN = 20;
export const CHAPTER_TEST_LEN = 30;
export const REVIEW_LEN = 30;

// Tests favour what she has not mastered yet: last-answer-wrong first, then never seen, then the rest.
export function pickForTest(state: State, pool: readonly Question[], n: number, r: Rng): Question[] {
  const rank = (q: Question) => {
    const rec = state.q[q.id];
    if (!rec) return 1;
    return rec[0] === 0 ? 0 : 2 + rec[0];
  };
  const groups = new Map<number, Question[]>();
  for (const q of r.shuffle(pool)) groups.set(rank(q), [...(groups.get(rank(q)) ?? []), q]);
  const ordered = [...groups.keys()].sort((a, b) => a - b).flatMap((k) => groups.get(k)!);
  return r.shuffle(ordered.slice(0, n));
}

// One statement from every chapter, the rest at random from the whole bank.
// shortcut: the ministry's per-chapter quota is unpublished for this bank; swap in the official table if it appears.
export function pickForExam(byChapter: readonly (readonly Question[])[], r: Rng, n = EXAM.questions): Question[] {
  const chs = byChapter.filter((qs) => qs.length);
  const out = chs.slice(0, n).map((qs) => r.sample(qs, 1)[0]);
  const taken = new Set(out.map((q) => q.id));
  const rest = chs.flat().filter((q) => !taken.has(q.id));
  return r.shuffle(out.concat(r.sample(rest, n - out.length)));
}

export function scoreExam(items: readonly Question[], answers: Record<string, boolean>) {
  const wrong = items.filter((q) => answers[q.id] !== q.a);
  return { errors: wrong.length, wrong, passed: wrong.length <= EXAM.maxErrors };
}

// Words that flip the meaning of a statement; highlighting them trains careful reading.
export const TRAPS = ['sempre', 'mai', 'solo', 'soltanto', 'solamente', 'esclusivamente', 'unicamente', 'in ogni caso', 'comunque',
  'qualsiasi', 'qualunque', 'tutti', 'tutte', 'nessun', 'nessuno', 'nessuna', 'non', 'anche', 'almeno', 'obbligatoriamente', 'sicuramente'];
const TRAP_RE = new RegExp(`(?<![\\p{L}])(${TRAPS.map((w) => w.replace(/ /g, '\\s+')).join('|')})(?![\\p{L}])`, 'giu');

/** Splits text into plain and trap-word parts, for highlighting without building HTML. */
export function splitTraps(text: string): { t: string; trap: boolean }[] {
  const out: { t: string; trap: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(TRAP_RE)) {
    if (m.index > last) out.push({ t: text.slice(last, m.index), trap: false });
    out.push({ t: m[0], trap: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last), trap: false });
  return out;
}
