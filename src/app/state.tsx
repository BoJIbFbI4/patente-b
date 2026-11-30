import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Content } from '../lib/content';
import { rng, today } from '../lib/core';
import { t as tr, type StrKey } from '../lib/i18n';
import { CHAPTER_TEST_LEN, EXAM, QUIZ_LEN, REVIEW_LEN, pickForExam, pickForTest, scoreExam } from '../lib/session';
import * as store from '../lib/store';
import type { Question, State } from '../lib/types';

export type RunKind = 'sub' | 'chapter' | 'mistakes' | 'review' | 'exam' | 'ids';
interface Run {
  kind: RunKind;
  arg: string;
  label: string;
  back: string;
  exam: boolean;
  items: string[];
  i: number;
  answers: Record<string, boolean>;
  started: number;
  done: boolean;
  italianOnly: boolean;
  peek: string | null;
}

const RUN_KEY = 'patenteb.run';
function loadRun(): Run | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(RUN_KEY) ?? 'null');
    return r && Array.isArray(r.items) && r.items.every((id: unknown) => typeof id === 'string') ? r : null;
  } catch {
    return null;
  }
}

function useHash() {
  const [hash, setHash] = useState(() => location.hash || '#/');
  useEffect(() => {
    const on = () => { setHash(location.hash || '#/'); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
}

let itVoice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => /^it[-_]/i.test(v.lang));
  itVoice = vs.find((v) => /premium|enhanced|alice|federica|luca/i.test(v.name)) ?? vs[0] ?? null;
}
if (typeof speechSynthesis !== 'undefined') { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function useAppState(C: Content) {
  const [S, setS] = useState<State>(store.load);
  const [run, setRunRaw] = useState<Run | null>(loadRun);
  const hash = useHash();

  useEffect(() => { store.save(S); }, [S]);
  // A save from another tab (two Safari windows) replaces this tab's copy, so neither overwrites the other's progress.
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === store.KEY) setS(store.load()); };
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  }, []);
  const setRun = useCallback((r: Run | null) => {
    setRunRaw(r);
    try { r ? sessionStorage.setItem(RUN_KEY, JSON.stringify(r)) : sessionStorage.removeItem(RUN_KEY); } catch { /* private mode: the run just won't survive a reload */ }
  }, []);

  const ui = S.lang === 'it' ? 'it' : 'ru';
  const t = useCallback((key: StrKey, p?: Record<string, string | number>) => tr(ui, key, p), [ui]);
  const go = (h: string) => { location.hash = h; };
  const update = (fn: (s: State) => State) => setS(fn);
  const day = today();

  const speak = (text: string) => {
    if (typeof speechSynthesis === 'undefined' || !S.tts) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    u.rate = 0.92;
    if (itVoice) u.voice = itVoice;
    speechSynthesis.speak(u);
  };

  const startRun = (kind: RunKind, arg = '') => {
    const r = rng(Date.now());
    let items: Question[] = [];
    let back = '#/';
    let label = '';
    const chOf = (sub: string) => C.chapterById.get(parseInt(sub, 10));
    if (kind === 'sub') {
      items = pickForTest(S, C.bySub.get(arg) ?? [], QUIZ_LEN, r);
      back = `#/c/${parseInt(arg, 10)}`;
      const s = chOf(arg)?.subs.find((x) => x.id === arg);
      label = s ? (S.lang === 'ru' ? s.ru : s.it) : arg;
    } else if (kind === 'chapter') {
      items = pickForTest(S, C.byChapter.get(+arg) ?? [], CHAPTER_TEST_LEN, r);
      back = `#/c/${arg}`;
      label = `${t('chapterTest')} ${arg}`;
    } else if (kind === 'mistakes') {
      items = store.mistakes(S, arg ? C.byChapter.get(+arg) ?? [] : C.all).slice(0, REVIEW_LEN);
      back = arg ? `#/c/${arg}` : '#/mistakes';
      label = t('mistakes');
    } else if (kind === 'review') {
      items = store.due(S, C.all, day).slice(0, REVIEW_LEN);
      back = '#/review';
      label = t('review');
    } else if (kind === 'exam') {
      items = pickForExam(C.chapters.map((c) => C.byChapter.get(c.id)!), r);
      back = '#/exam';
      label = t('exam');
    } else {
      items = arg.split(',').map((id) => C.byId.get(id)).filter((q): q is Question => !!q);
      label = t('retryWrong');
    }
    if (!items.length) return;
    setRun({
      kind, arg, label, back, exam: kind === 'exam', items: items.map((q) => q.id), i: 0, answers: {},
      started: Date.now(), done: false, italianOnly: kind === 'exam' && S.examItalianOnly, peek: null,
    });
    go('#/play');
  };

  const finishRun = () => {
    if (!run || run.done) return;
    const qs = run.items.map((id) => C.byId.get(id)!).filter(Boolean);
    let s = S;
    if (run.exam) {
      for (const q of qs) if (run.answers[q.id] !== undefined) s = store.grade(s, q.id, run.answers[q.id] === q.a, day);
      const sc = scoreExam(qs, run.answers);
      s = store.recordExam(s, {
        at: Date.now(), errors: sc.errors, total: qs.length, passed: sc.passed,
        secs: Math.round(Math.min(Date.now() - run.started, EXAM.minutes * 60000) / 1000), wrong: sc.wrong.map((q) => q.id),
      });
    } else {
      const right = qs.filter((q) => run.answers[q.id] === q.a).length;
      if (run.kind === 'sub') s = store.recordQuiz(s, run.arg, right, qs.length, Date.now());
      if (run.kind === 'chapter') s = store.recordQuiz(s, `ch${run.arg}`, right, qs.length, Date.now());
    }
    setS(s);
    setRun({ ...run, done: true });
    go('#/result');
  };

  const answer = (val: boolean) => {
    if (!run || run.done) return;
    const id = run.items[run.i];
    if (run.exam) {
      setRun({ ...run, answers: { ...run.answers, [id]: val }, i: Math.min(run.i + 1, run.items.length - 1) });
      return;
    }
    if (run.answers[id] !== undefined) return;
    const q = C.byId.get(id)!;
    setS((s) => store.grade(s, id, val === q.a, day));
    setRun({ ...run, answers: { ...run.answers, [id]: val } });
  };

  const move = (delta: number) => {
    if (!run || run.done) return;
    if (!run.exam && delta > 0 && run.answers[run.items[run.i]] === undefined) return;
    const ni = run.i + delta;
    if (ni < 0) return;
    if (ni >= run.items.length) { if (!run.exam) finishRun(); return; }
    setRun({ ...run, i: ni, peek: null });
  };

  // Titles: Russian only in RU mode; IT+RU shows the Italian and the views add the Russian under it.
  const pick = (o: { it: string; ru?: string }) => (S.lang === 'ru' ? o.ru || o.it : o.it);

  return { C, S, update, run, setRun, hash, go, t, ui, day, speak, startRun, finishRun, answer, move, pick };
}

export type App = ReturnType<typeof useAppState>;
const Ctx = createContext<App | null>(null);

export function AppProvider({ content, children }: { content: Content; children: ReactNode }) {
  const app = useAppState(content);
  return <Ctx.Provider value={app}>{children}</Ctx.Provider>;
}

export function useApp(): App {
  const app = useContext(Ctx);
  if (!app) throw new Error('useApp outside AppProvider');
  return app;
}

export const useStats = (qs: readonly { id: string }[]) => {
  const { S, day } = useApp();
  return useMemo(() => store.stats(S, qs, day), [S, qs, day]);
};
