import { useEffect, useRef, useState } from 'react';
import { Progress } from '@base-ui/react/progress';
import { useApp } from '../app/state';
import { Bi, Icon, ItalianText, SpeakButton, btn } from '../components/ui';
import { Lightbox } from '../components/Lightbox';
import { figUrl } from '../lib/content';
import { EXAM, splitTraps } from '../lib/session';
import type { Question } from '../lib/types';

const fmt = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function Explain({ q }: { q: Question }) {
  const { C, S } = useApp();
  const ex = C.quesiti[q.quesito];
  if (!ex) return null;
  const [itT, ruT, it, ru] = ex;
  return (
    <div className="mt-3">
      <div className="font-semibold">{S.lang === 'ru' ? ruT : itT}{S.lang === 'both' && <span className="font-normal text-muted"> · {ruT}</span>}</div>
      <Bi it={it} ru={ru} className="mt-1" />
    </div>
  );
}

function useExamClock(started: number, active: boolean, onTimeout: () => void) {
  const [now, setNow] = useState(Date.now);
  const timeout = useRef(onTimeout);
  timeout.current = onTimeout;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  const left = Math.max(0, started + EXAM.minutes * 60000 - now);
  useEffect(() => { if (active && left === 0) timeout.current(); }, [active, left]);
  return left;
}

export function Play() {
  const { C, S, run, setRun, t, answer, move, finishRun, speak, update } = useApp();
  const [zoom, setZoom] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const touch = useRef<{ x: number; y: number; at: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const left = useExamClock(run?.started ?? 0, !!run?.exam && !run.done, finishRun);

  const q = run && !run.done ? C.byId.get(run.items[run.i]) : undefined;
  useEffect(() => {
    if (!run || run.done || !q) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'v' || k === '1') answer(true);
      else if (k === 'f' || k === '2') answer(false);
      else if (k === 'arrowright' || k === 'enter') move(1);
      else if (k === 'arrowleft') move(-1);
      else if (k === 't') setRun({ ...run, peek: run.peek === q.id ? null : q.id });
      else if (k === 's') speak(q.it);
      else if (k === 'l') update((s) => ({ ...s, lang: ({ it: 'ru', ru: 'both', both: 'it' } as const)[s.lang] }));
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const gone = !run || run.done || !q;
  useEffect(() => { if (gone) location.hash = run?.done ? '#/result' : '#/'; }, [gone, run?.done]);
  if (!run || run.done || !q) return null;

  const n = run.items.length;
  const a = run.answers[q.id];
  const answered = a !== undefined;
  const showRu = !!q.ru && !run.italianOnly && !(S.trans === 'off' && S.lang === 'it');
  const transOpen = showRu && (S.lang === 'both' || S.trans === 'always' || run.peek === q.id || held);
  const ruFirst = showRu && S.lang === 'ru';
  const last = run.i === n - 1;

  const onDown = (e: React.PointerEvent) => {
    touch.current = { x: e.clientX, y: e.clientY, at: Date.now() };
    if (e.pointerType !== 'mouse' && (e.target as HTMLElement).closest('[data-peek]')) holdTimer.current = setTimeout(() => setHeld(true), 280);
  };
  const onUp = (e: React.PointerEvent) => {
    clearTimeout(holdTimer.current);
    setHeld(false);
    const s = touch.current;
    touch.current = null;
    if (!s || e.pointerType === 'mouse') return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Date.now() - s.at < 600 && Math.abs(dx) > 70 && Math.abs(dy) < 50) move(dx < 0 ? 1 : -1);
  };

  const answerBtn = (val: boolean) => {
    const pressed = a === val;
    const isRight = !run.exam && answered && q.a === val;
    const base = val ? 'text-sign-green ring-sign-green/50 data-[on=true]:bg-sign-green' : 'text-sign-red ring-sign-red/50 data-[on=true]:bg-sign-red';
    return (
      <button type="button" data-on={pressed} disabled={!run.exam && answered} onClick={() => answer(val)}
        className={`relative flex min-h-18 items-center justify-center gap-3 rounded-2xl bg-surface text-2xl font-extrabold tracking-wide ring-2 transition active:scale-[.98] data-[on=true]:text-white data-[on=true]:shadow-lg disabled:cursor-default ${base} ${isRight ? 'outline-4 outline-offset-2 outline-sign-green/40' : ''}`}
        style={{ fontFamily: 'var(--font-display)' }}>
        {val ? 'VERO' : 'FALSO'}
        <kbd className="hidden rounded-md px-1.5 text-xs font-semibold opacity-60 ring-1 ring-current [@media(hover:hover)]:inline">{val ? 'V' : 'F'}</kbd>
      </button>
    );
  };

  const statement = ruFirst ? (
    <>
      <p className="text-2xl leading-snug font-semibold text-balance lg:text-[1.7rem]">{q.ru}</p>
      <p className="mt-3 border-l-2 border-sign-blue/40 pl-3 text-lg text-muted" lang="it"><ItalianText text={q.it} /> <SpeakButton text={q.it} /></p>
    </>
  ) : (
    <>
      <p data-peek className={`text-2xl leading-snug font-semibold text-balance lg:text-[1.7rem] ${showRu ? 'select-none [-webkit-touch-callout:none]' : ''}`} lang="it">
        <ItalianText text={q.it} traps={run.exam ? undefined : splitTraps} /> <SpeakButton text={q.it} />
      </p>
      {showRu && (transOpen
        ? <p className="mt-3 border-l-2 border-sign-blue/40 pl-3 text-lg text-muted">{q.ru}</p>
        : <div className="mt-3 flex flex-wrap items-center gap-3">
            <button className={btn('ghost', 'min-h-10 px-3 ring-1 ring-sign-blue/25')} onClick={() => setRun({ ...run, peek: q.id })}>{t('showTrans')}</button>
            <span className="text-sm text-muted [@media(hover:hover)]:hidden">{t('holdToPeek')}</span>
          </div>)}
    </>
  );

  return (
    <div className={run.exam ? 'grid gap-6 xl:grid-cols-[1fr_15rem]' : 'mx-auto max-w-4xl'}>
      <div className="min-w-0">
        <div className="mb-5 flex items-center gap-4">
          <a href={run.back} onClick={() => setRun(null)} className={btn('quiet', 'min-h-10 px-3')}><Icon name="back" />{t('quit')}</a>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{run.label}</div>
            <div className="text-sm text-muted">{t('question', { i: run.i + 1, n })}</div>
          </div>
          {run.exam && <div className={`text-3xl font-bold tabular-nums ${left < 120000 ? 'text-sign-red' : ''}`} style={{ fontFamily: 'var(--font-display)' }} aria-label={t('timeLeft')}>{fmt(left)}</div>}
        </div>
        <Progress.Root value={run.exam ? (100 * Object.keys(run.answers).length) / n : (100 * (run.i + (answered ? 1 : 0))) / n} className="mb-5" aria-label={t('question', { i: run.i + 1, n })}>
          <Progress.Track className="block h-1 overflow-hidden rounded-full bg-line">
            <Progress.Indicator className="block h-full rounded-full bg-sign-blue transition-[width] duration-300" />
          </Progress.Track>
        </Progress.Root>

        <div className="touch-pan-y" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { clearTimeout(holdTimer.current); setHeld(false); touch.current = null; }}>
          <div className={`grid gap-6 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line lg:p-8 ${q.fig ? 'md:grid-cols-[minmax(0,15rem)_1fr]' : ''}`}>
            {q.fig && (
              <button type="button" onClick={() => setZoom(figUrl(q.fig!))} className="grid aspect-square place-items-center self-start rounded-2xl bg-white p-3 ring-1 ring-line" aria-label="zoom">
                <img src={figUrl(q.fig)} alt="" className="max-h-full max-w-full object-contain" />
              </button>
            )}
            <div className="min-w-0">{statement}</div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">{answerBtn(true)}{answerBtn(false)}</div>

          {!run.exam && answered && (
            <div className={`mt-5 rounded-2xl p-5 ${a === q.a ? 'bg-ok' : 'bg-bad'}`} role="status">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <b className="text-lg">{a === q.a ? t('right') : t('wrong')}</b>
                <span>{t('correctIs', { a: q.a ? 'VERO' : 'FALSO' })}{S.lang !== 'it' && <span className="text-muted"> ({q.a ? t('veroRu') : t('falsoRu')})</span>}</span>
              </div>
              <Explain q={q} />
              {a !== q.a && <a className="mt-3 inline-block font-semibold text-sign-blue" href={`#/l/${q.sub}`}>{t('toLesson')} →</a>}
            </div>
          )}

          <div className="mt-5 flex justify-between gap-3">
            <button className={btn('quiet')} disabled={run.i === 0} onClick={() => move(-1)}><Icon name="back" />{t('prev')}</button>
            {run.exam
              ? <button className={btn(last ? 'go' : 'quiet')} onClick={() => (last ? finishRun() : move(1))}>{last ? t('submit') : t('next')}<Icon name="arrow" /></button>
              : <button className={btn('primary')} disabled={!answered} onClick={() => move(1)}>{last ? t('finish') : t('next')}<Icon name="arrow" /></button>}
          </div>
        </div>
      </div>

      {run.exam && (
        <aside className="xl:sticky xl:top-8 xl:self-start">
          <div className="grid grid-cols-10 gap-1.5 xl:grid-cols-5">
            {run.items.map((id, k) => (
              <button key={id} onClick={() => setRun({ ...run, i: k, peek: null })} aria-current={k === run.i ? 'true' : undefined}
                className={`min-h-10 rounded-lg text-sm font-bold ring-1 transition aria-[current=true]:ring-2 aria-[current=true]:ring-sign-blue ${run.answers[id] !== undefined ? 'bg-sign-blue/12 text-sign-blue ring-sign-blue/30' : 'bg-surface ring-line'}`}>
                {k + 1}
              </button>
            ))}
          </div>
          <button className={btn('go', 'mt-4 w-full')} onClick={finishRun}>{t('submit')}</button>
        </aside>
      )}
      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
