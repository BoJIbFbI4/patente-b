import { useEffect, useState } from 'react';
import { useApp } from '../app/state';
import { Bi, Empty, Icon, SpeakButton, btn } from '../components/ui';
import { Lightbox } from '../components/Lightbox';
import { figUrl } from '../lib/content';
import type { Block } from '../lib/types';

function Blocks({ blocks }: { blocks: Block[] }) {
  const { S, pick } = useApp();
  const [zoom, setZoom] = useState<string | null>(null);
  return (
    <div className="grid gap-5 text-[1.05rem] leading-relaxed">
      {blocks.map((b, i) => {
        if (b.t === 'h') return <h2 key={i} className="mt-3 text-xl font-bold tracking-tight">{pick({ it: b.it!, ru: b.ru })}{S.lang === 'both' && b.ru && <span className="block text-base font-normal text-muted">{b.ru}</span>}</h2>;
        if (b.t === 'p') return <Bi key={i} it={b.it!} ru={b.ru} />;
        if (b.t === 'tip' || b.t === 'warn')
          return (
            <div key={i} className={`flex gap-3 rounded-2xl p-4 ${b.t === 'warn' ? 'bg-sign-red/8 ring-1 ring-sign-red/25' : 'bg-sign-yellow/15 ring-1 ring-sign-yellow/40'}`}>
              <Icon name={b.t === 'warn' ? 'alert' : 'spark'} className={`mt-0.5 size-5 ${b.t === 'warn' ? 'text-sign-red' : 'text-[#9a6b00] dark:text-sign-yellow'}`} />
              <Bi it={b.it!} ru={b.ru} className="min-w-0" />
            </div>
          );
        if (b.t === 'list')
          return <ul key={i} className="grid gap-2 pl-5 marker:text-sign-blue [list-style:disc]">{b.items!.map((x, j) => <Bi key={j} as="li" it={x.it} ru={x.ru} />)}</ul>;
        if (b.t === 'img')
          return (
            <div key={i} className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-4">
              {b.items!.map((x, j) => (
                <figure key={j} className="m-0 grid content-start gap-2 text-center text-sm">
                  <button type="button" onClick={() => setZoom(figUrl(x.fig!))} className="grid aspect-square place-items-center rounded-2xl bg-white p-3 ring-1 ring-line">
                    <img src={figUrl(x.fig!)} alt={x.it} loading="lazy" className="max-h-full max-w-full object-contain" />
                  </button>
                  <Bi as="span" it={x.it} ru={x.ru} />
                </figure>
              ))}
            </div>
          );
        if (b.t === 'terms')
          return (
            <ul key={i} className="flex flex-wrap gap-2">
              {b.items!.map((x, j) => (
                <li key={j} className="flex items-center gap-2 rounded-full bg-raised py-1 pr-1 pl-4 text-sm ring-1 ring-line">
                  <b lang="it">{x.it}</b>{S.lang !== 'it' && <span className="text-muted">{x.ru}</span>}<SpeakButton text={x.it} className="size-8" />
                </li>
              ))}
            </ul>
          );
        return null;
      })}
      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}

export function LessonView({ subId }: { subId: string }) {
  const { C, S, t, pick, update, startRun } = useApp();
  const ch = parseInt(subId, 10);
  const c = C.chapterById.get(ch);
  const idx = c?.subs.findIndex((s) => s.id === subId) ?? -1;
  const s = c?.subs[idx];
  const lesson = C.lessons[subId];
  useEffect(() => {
    if (lesson) update((st) => (st.read[subId] ? st : { ...st, read: { ...st.read, [subId]: Date.now() } }));
  }, [subId]);
  if (!c || !s) return <Empty>{t('soon')}</Empty>;
  const next = c.subs[idx + 1];
  return (
    <article className="mx-auto grid max-w-3xl gap-6">
      <nav className="flex gap-2 text-sm font-semibold text-sign-blue"><a href="#/">{t('chapters')}</a><span className="text-muted">/</span><a href={`#/c/${ch}`}>{t('chapter', { n: ch })}</a></nav>
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-balance">{pick(s)}</h1>
        {S.lang === 'both' && <p className="text-lg text-muted">{s.ru}</p>}
      </header>
      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line md:p-9">{lesson ? <Blocks blocks={lesson.blocks} /> : <p className="text-muted">{t('soon')}</p>}</div>
      <div className="flex flex-wrap gap-3">
        <button className={btn('primary')} onClick={() => startRun('sub', subId)}><Icon name="check" />{t('test')}: {pick(s)}</button>
        {next
          ? <a className={btn('quiet')} href={`#/l/${next.id}`}>{pick(next)}<Icon name="arrow" /></a>
          : <button className={btn('quiet')} onClick={() => startRun('chapter', String(ch))}>{t('chapterTest')}<Icon name="arrow" /></button>}
      </div>
    </article>
  );
}

export function InfoView({ id }: { id: string }) {
  const { C, S, t, pick } = useApp();
  const l = C.info[id];
  if (!l) return <Empty>{t('soon')}</Empty>;
  return (
    <article className="mx-auto grid max-w-3xl gap-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-balance">{pick(l)}</h1>
        {S.lang === 'both' && <p className="text-lg text-muted">{l.ru}</p>}
      </header>
      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line md:p-9"><Blocks blocks={l.blocks} /></div>
    </article>
  );
}
