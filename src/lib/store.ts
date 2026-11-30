import type { ExamRec, QRec, State, SubRec } from './types';

// Progress lives in localStorage under the same key and shape as the first (plain JS) version, so saved progress carries over.
const KEY = 'patenteb.v1';
// Leitner boxes: days until a question comes back after a right answer in box 1..5.
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MASTERED_BOX = 3;
const EXAMS_CAP = 60;
const DAYS_CAP = 400;

export const defaults = (): State => ({
  v: 1, lang: 'ru', trans: 'tap', tts: true, examItalianOnly: true, q: {}, subs: {}, exams: [], read: {}, days: {},
});

const isInt = Number.isInteger;
const validQ = (r: unknown): r is QRec => Array.isArray(r) && r.length === 4 && r.every(isInt) && r[0] >= 0 && r[0] <= 5;
const validSub = (s: any): s is SubRec => !!s && typeof s === 'object' && isInt(s.best) && isInt(s.last) && isInt(s.n) && isInt(s.at);
const validExam = (e: any): e is ExamRec =>
  !!e && typeof e === 'object' && isInt(e.at) && isInt(e.errors) && isInt(e.total) && isInt(e.secs) &&
  typeof e.passed === 'boolean' && Array.isArray(e.wrong) && e.wrong.every((x: unknown) => typeof x === 'string');

function pickValid<T>(obj: unknown, ok: (v: unknown) => v is T): Record<string, T> {
  const out: Record<string, T> = {};
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) for (const [k, v] of Object.entries(obj)) if (ok(v)) out[k] = v;
  return out;
}

// Every read is validated: a corrupt or foreign value falls back to defaults.
export function sanitize(raw: any): State {
  const d = defaults();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return d;
  return {
    v: 1,
    lang: ['it', 'ru', 'both'].includes(raw.lang) ? raw.lang : d.lang,
    trans: ['tap', 'always', 'off'].includes(raw.trans) ? raw.trans : d.trans,
    tts: typeof raw.tts === 'boolean' ? raw.tts : d.tts,
    examItalianOnly: typeof raw.examItalianOnly === 'boolean' ? raw.examItalianOnly : d.examItalianOnly,
    q: pickValid(raw.q, validQ),
    subs: pickValid(raw.subs, validSub),
    exams: Array.isArray(raw.exams) ? raw.exams.filter(validExam).slice(-EXAMS_CAP) : [],
    read: pickValid(raw.read, (v): v is number => isInt(v)),
    days: pickValid(raw.days, (v): v is number => isInt(v)),
  };
}

export function load(): State {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaults();
  }
}

export function save(state: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// One answer moves the question between Leitner boxes; a wrong answer sends it back to box 0, due today.
export function grade(state: State, qid: string, correct: boolean, day: number): State {
  const [box, , seen, wrong] = state.q[qid] ?? [0, 0, 0, 0];
  const nb = correct ? Math.min(5, box + 1) : 0;
  const days: Record<string, number> = { ...state.days, [day]: (state.days[day] ?? 0) + 1 };
  const keys = Object.keys(days);
  if (keys.length > DAYS_CAP) for (const k of keys.sort((a, b) => +a - +b).slice(0, keys.length - DAYS_CAP)) delete days[k];
  return { ...state, q: { ...state.q, [qid]: [nb, day + INTERVALS[nb], seen + 1, wrong + (correct ? 0 : 1)] }, days };
}

export function recordQuiz(state: State, key: string, right: number, total: number, now: number): State {
  const pct = Math.round((100 * right) / total);
  const rec = state.subs[key] ?? { best: 0, last: 0, n: 0, at: 0 };
  return { ...state, subs: { ...state.subs, [key]: { best: Math.max(rec.best, pct), last: pct, n: rec.n + 1, at: now } } };
}

export const recordExam = (state: State, exam: ExamRec): State => ({ ...state, exams: [...state.exams, exam].slice(-EXAMS_CAP) });

export function stats(state: State, questions: readonly { id: string }[], day: number) {
  let seen = 0, known = 0, mastered = 0, due = 0, mistakes = 0;
  for (const q of questions) {
    const r = state.q[q.id];
    if (!r) continue;
    seen++;
    if (r[0] >= 1) known++;
    if (r[0] >= MASTERED_BOX) mastered++;
    if (r[1] <= day && r[0] < 5) due++;
    if (r[0] === 0 && r[3] > 0) mistakes++;
  }
  return { total: questions.length, seen, known, mastered, due, mistakes };
}

// Questions whose last answer was wrong, most-missed first.
export const mistakes = <T extends { id: string }>(state: State, questions: readonly T[]) =>
  questions.filter((q) => { const r = state.q[q.id]; return r && r[0] === 0 && r[3] > 0; })
    .sort((a, b) => state.q[b.id][3] - state.q[a.id][3]);

export const due = <T extends { id: string }>(state: State, questions: readonly T[], day: number) =>
  questions.filter((q) => { const r = state.q[q.id]; return r && r[1] <= day && r[0] < 5; })
    .sort((a, b) => state.q[a.id][0] - state.q[b.id][0] || state.q[a.id][1] - state.q[b.id][1]);

export function streak(state: State, day: number) {
  let n = 0;
  let d = state.days[day] ? day : day - 1;
  while (state.days[d]) { n++; d--; }
  return n;
}

// Backup code: the state as base64 JSON, so it survives copy/paste through chat apps and notes.
export function exportCode(state: State) {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(state))) bin += String.fromCharCode(b);
  return 'PB1:' + btoa(bin);
}

export function importCode(code: string): State | null {
  const m = /^PB1:([A-Za-z0-9+/=\s]+)$/.exec(String(code).trim());
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/\s+/g, ''));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    return raw && raw.v === 1 ? sanitize(raw) : null;
  } catch {
    return null;
  }
}
