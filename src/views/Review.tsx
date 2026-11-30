import { useApp } from '../app/state';
import { Empty, Icon, SignBadge, btn } from '../components/ui';
import { REVIEW_LEN } from '../lib/session';
import * as store from '../lib/store';
import { ReviewItem } from './Result';

export function ReviewView() {
  const { C, S, t, pick, day, startRun } = useApp();
  const due = store.due(S, C.all, day);
  return (
    <div className="grid gap-6">
      <header><h1 className="text-3xl font-bold tracking-tight">{t('review')}</h1><p className="text-muted">{t('reviewSub')}</p></header>
      {due.length ? (
        <>
          <div><button className={btn('primary')} onClick={() => startRun('review')}><Icon name="repeat" />{t('reviewStart', { n: Math.min(due.length, REVIEW_LEN) })}</button></div>
          <div className="grid gap-3 md:grid-cols-2">
            {C.chapters.map((c) => {
              const n = store.due(S, C.byChapter.get(c.id)!, day).length;
              return n ? (
                <a key={c.id} href={`#/c/${c.id}`} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line">
                  <SignBadge n={c.id} className="size-10" /><span className="flex-1 font-semibold">{pick(c)}</span>
                  <span className="rounded-full bg-sign-blue px-2.5 text-sm leading-6 font-bold text-white">{n}</span>
                </a>
              ) : null;
            })}
          </div>
        </>
      ) : <Empty>{t('reviewEmpty')}</Empty>}
    </div>
  );
}

export function MistakesView() {
  const { C, S, t, startRun } = useApp();
  const mis = store.mistakes(S, C.all);
  return (
    <div className="grid gap-6">
      <header><h1 className="text-3xl font-bold tracking-tight">{t('mistakes')}</h1><p className="text-muted">{t('mistakesSub')}</p></header>
      {mis.length ? (
        <>
          <div><button className={btn('primary')} onClick={() => startRun('mistakes')}><Icon name="alert" />{t('mistakesStart', { n: Math.min(mis.length, REVIEW_LEN) })}</button></div>
          <div className="grid gap-3">{mis.slice(0, 60).map((q) => <ReviewItem key={q.id} q={q} given={!q.a} />)}</div>
        </>
      ) : <Empty>{t('mistakesEmpty')}</Empty>}
    </div>
  );
}
