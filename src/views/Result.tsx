import { useEffect, useState } from 'react';
import { useApp } from '../app/state';
import { Bi, Icon, SpeakButton, btn } from '../components/ui';
import { Lightbox } from '../components/Lightbox';
import { figUrl } from '../lib/content';
import { EXAM } from '../lib/session';
import type { Question } from '../lib/types';
import { Explain } from './Play';

export function ReviewItem({ q, given }: { q: Question; given: boolean | undefined }) {
  const { t } = useApp();
  const [zoom, setZoom] = useState<string | null>(null);
  const ok = given === q.a;
  return (
    <div className={`grid gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line ${q.fig ? 'sm:grid-cols-[6rem_1fr]' : ''}`}>
      {q.fig && (
        <button type="button" onClick={() => setZoom(figUrl(q.fig!))} className="grid size-24 place-items-center rounded-xl bg-white p-2 ring-1 ring-line">
          <img src={figUrl(q.fig)} alt="" className="max-h-full max-w-full object-contain" />
        </button>
      )}
      <div className="min-w-0">
        <Bi it={q.it} ru={q.ru} className="font-semibold" />
        <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
          <span className={`rounded-full px-2.5 py-0.5 font-bold text-white ${q.a ? 'bg-sign-green' : 'bg-sign-red'}`}>{q.a ? 'VERO' : 'FALSO'}</span>
          {!ok && <span className="text-muted">{t('yourAnswer', { a: given === undefined ? t('noAnswer') : given ? 'VERO' : 'FALSO' })}</span>}
          <SpeakButton text={q.it} />
          <a className="font-semibold text-sign-blue" href={`#/l/${q.sub}`}>{t('toLesson')}</a>
        </div>
        {!ok && <div className="text-[.95rem]"><Explain q={q} /></div>}
      </div>
      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}

function Ring({ pct, ok }: { pct: number; ok: boolean }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-28 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={ok ? 'var(--color-sign-green)' : 'var(--color-sign-red)'} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} className="transition-[stroke-dasharray] duration-700" />
      <text x="50" y="58" textAnchor="middle" fontSize="24" fontWeight="800" fill="currentColor" transform="rotate(90 50 50)" style={{ fontFamily: 'var(--font-display)' }}>{pct}%</text>
    </svg>
  );
}

export function Result() {
  const { C, run, setRun, t, startRun } = useApp();
  useEffect(() => { if (!run || !run.done) location.hash = '#/'; }, [run]);
  if (!run || !run.done) return null;
  const qs = run.items.map((id) => C.byId.get(id)!).filter(Boolean);
  const wrong = qs.filter((q) => run.answers[q.id] !== q.a);
  const right = qs.length - wrong.length;
  const pct = Math.round((100 * right) / qs.length);
  const ok = run.exam ? wrong.length <= EXAM.maxErrors : pct >= 90;
  const again = (kind: Parameters<typeof startRun>[0], arg: string) => { setRun(null); startRun(kind, arg); };
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{t('resultTitle')}: {run.label}</h1>
      <div className="flex flex-wrap items-center gap-6 rounded-3xl bg-surface p-6 ring-1 ring-line">
        <Ring pct={pct} ok={ok} />
        <div>
          {run.exam && <div className={`text-3xl font-bold ${ok ? 'text-sign-green' : 'text-sign-red'}`}>{ok ? t('passed') : t('failed')}</div>}
          {run.exam && <div className="text-muted">{t('errorsN', { e: wrong.length, m: EXAM.maxErrors })}</div>}
          <div className="text-lg font-semibold">{t('resultScore', { r: right, n: qs.length })}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {!!wrong.length && <button className={btn('primary')} onClick={() => again('ids', wrong.map((q) => q.id).join(','))}><Icon name="repeat" />{t('retryWrong')} ({wrong.length})</button>}
        <button className={btn('quiet')} onClick={() => again(run.kind, run.arg)}><Icon name="repeat" />{t('retry')}</button>
        <a className={btn('ghost')} href={run.back} onClick={() => setRun(null)}>{t('backToChapter')}</a>
      </div>
      {!!wrong.length && (
        <section className="grid gap-3">
          <h2 className="text-xl font-bold tracking-tight">{t('reviewWrong')}</h2>
          {wrong.map((q) => <ReviewItem key={q.id} q={q} given={run.answers[q.id]} />)}
        </section>
      )}
    </div>
  );
}
