import { useApp, useStats } from '../app/state';
import { Empty, Icon, Mastery, SignBadge, btn } from '../components/ui';
import { REVIEW_LEN } from '../lib/session';
import type { Sub } from '../lib/types';

function SubRow({ s, n }: { s: Sub; n: number }) {
  const { C, S, t, pick, startRun } = useApp();
  const qs = C.all.filter((q) => q.sub === s.id);
  const st = useStats(qs);
  const rec = S.subs[s.id];
  const read = !!S.read[s.id];
  return (
    <div className="grid gap-3 rounded-2xl bg-surface p-5 ring-1 ring-line">
      <div className="flex items-start gap-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-bold text-muted tabular-nums">{n}</span>
        <div className="min-w-0 flex-1">
          <div className="leading-snug font-semibold">{pick(s)}</div>
          {S.lang === 'both' && <div className="text-sm text-muted">{s.ru}</div>}
          <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
            <span>{t('questionsN', { n: qs.length })}</span>
            {read && <span className="font-semibold text-sign-green">✓ {t('lessonRead')}</span>}
            <span>{rec ? t('best', { p: rec.best }) : t('notTried')}</span>
            {!!st.mistakes && <span className="font-semibold text-sign-red">{t('mistakes')}: {st.mistakes}</span>}
          </div>
        </div>
      </div>
      <Mastery {...st} label={t('mastered', { n: st.mastered, t: st.total })} />
      <div className="flex gap-2">
        {C.lessons[s.id] && <a href={`#/l/${s.id}`} className={btn(read ? 'quiet' : 'primary', 'flex-1')}><Icon name="book" />{t('lesson')}</a>}
        <button className={btn(read || !C.lessons[s.id] ? 'primary' : 'quiet', 'flex-1')} onClick={() => startRun('sub', s.id)}><Icon name="check" />{t('test')}</button>
      </div>
    </div>
  );
}

export function ChapterView({ id }: { id: number }) {
  const { C, S, t, pick, startRun } = useApp();
  const c = C.chapterById.get(id);
  const st = useStats(C.byChapter.get(id) ?? []);
  if (!c) return <Empty>{t('soon')}</Empty>;
  const rec = S.subs[`ch${id}`];
  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-start gap-5">
        <SignBadge n={id} className="size-16" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-muted">{t('chapter', { n: id })}</div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">{pick(c)}</h1>
          {S.lang === 'both' && <div className="text-lg text-muted">{c.ru}</div>}
          {c.full !== c.it && <p className="mt-2 max-w-prose text-sm text-muted" lang="it">{c.full}</p>}
        </div>
      </header>
      <div className="grid gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{t('mastered', { n: st.mastered, t: st.total })}</span>{rec && <span className="text-muted">{t('chapterTest')}: {t('best', { p: rec.best })}</span>}</div>
          <Mastery {...st} label={t('mastered', { n: st.mastered, t: st.total })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btn('primary')} onClick={() => startRun('chapter', String(id))}><Icon name="check" />{t('chapterTest')}</button>
          {!!st.mistakes && <button className={btn('quiet')} onClick={() => startRun('mistakes', String(id))}><Icon name="alert" />{t('mistakesStart', { n: Math.min(st.mistakes, REVIEW_LEN) })}</button>}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">{c.subs.map((s, i) => <SubRow key={s.id} s={s} n={i + 1} />)}</div>
    </div>
  );
}
