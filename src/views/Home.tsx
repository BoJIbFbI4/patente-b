import { useApp, useStats } from '../app/state';
import { Card, Icon, Mastery, SignBadge, btn, type IconName } from '../components/ui';
import * as store from '../lib/store';

// Study blocks for the home page; 20 and 23 sit together, so this is not the official chapter order.
const SECTIONS = [
  { it: 'Le basi', ru: 'Основы', chs: [1] },
  { it: 'Segnali, segnaletica e semafori', ru: 'Знаки, разметка и светофоры', chs: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { it: 'Norme di circolazione', ru: 'Правила движения', chs: [11, 12, 13, 14, 15, 16, 17] },
  { it: 'Sicurezza e conducente', ru: 'Безопасность и водитель', chs: [18, 19, 21, 22] },
  { it: 'Patente, documenti e responsabilità', ru: 'Права, документы и ответственность', chs: [20, 23] },
  { it: 'Veicolo e ambiente', ru: 'Автомобиль и экология', chs: [24, 25] },
];

function ChapterCard({ id }: { id: number }) {
  const { C, S, t, pick } = useApp();
  const c = C.chapterById.get(id)!;
  const qs = C.byChapter.get(id)!;
  const st = useStats(qs);
  return (
    <a href={`#/c/${id}`} className="group flex flex-col gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/5">
      <div className="flex items-start gap-4">
        <SignBadge n={id} />
        <div className="min-w-0 flex-1">
          <div className="leading-snug font-semibold">{pick(c)}</div>
          <div className="mt-0.5 text-sm text-muted">{S.lang === 'both' ? c.ru : t('questionsN', { n: qs.length })}</div>
        </div>
        <Icon name="arrow" className="mt-1 size-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-sign-blue" />
      </div>
      <Mastery {...st} label={t('mastered', { n: st.mastered, t: st.total })} />
    </a>
  );
}

function Action({ href, icon, title, sub, count, tone = 'text-sign-blue' }: { href: string; icon: IconName; title: string; sub: string; count?: number; tone?: string }) {
  return (
    <a href={href} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line transition hover:shadow-lg hover:shadow-ink/5">
      <span className={`grid size-11 place-items-center rounded-xl bg-raised ${tone}`}><Icon name={icon} className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-semibold">{title}{!!count && <span className="rounded-full bg-sign-red px-2 text-xs leading-5 font-bold text-white">{count}</span>}</span>
        <span className="block text-sm text-muted">{sub}</span>
      </span>
    </a>
  );
}

export function Home() {
  const { C, S, t, pick, day, startRun } = useApp();
  const st = useStats(C.all);
  const due = store.due(S, C.all, day).length;
  const mis = store.mistakes(S, C.all).length;
  const passed = S.exams.filter((e) => e.passed).length;

  // The next unread lesson, or the first subsection whose test was never taken.
  let next: { ch: number; sub: string; label: string; test: boolean } | null = null;
  outer: for (const c of C.chapters) for (const s of c.subs) {
    if (!S.read[s.id] && C.lessons[s.id]) { next = { ch: c.id, sub: s.id, label: pick(s), test: false }; break outer; }
    if (!S.subs[s.id]) { next = { ch: c.id, sub: s.id, label: pick(s), test: true }; break outer; }
  }

  const tiles: [number | string, string][] = [
    [st.mastered, t('statMastered')], [st.seen, t('statSeen')], [store.streak(S, day), t('statStreak')], [passed, t('statExams')],
  ];

  return (
    <div className="grid gap-10">
      <section className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="relative overflow-hidden p-7">
          <div className="absolute -top-10 -right-10 size-48 rounded-full bg-sign-blue/8" aria-hidden="true" />
          <h1 className="text-3xl font-bold tracking-tight text-balance">{t('hello')}</h1>
          <p className="mt-2 max-w-prose text-muted">{t('helloSub')}</p>
          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-raised p-4">
            <SignBadge n={next?.ch ?? 1} className="size-14" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-muted">{t('continue')}</div>
              <div className="truncate text-lg font-semibold">{next ? `${next.ch}. ${next.label}` : t('startFirst')}</div>
            </div>
            {next?.test
              ? <button className={btn('primary')} onClick={() => startRun('sub', next.sub)}><Icon name="check" />{t('test')}</button>
              : <a className={btn('primary')} href={next ? `#/l/${next.sub}` : '#/c/1'}><Icon name="book" />{t('lesson')}</a>}
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([v, label]) => (
            <Card key={label} className="flex flex-col justify-between p-5">
              <b className="text-4xl font-bold tracking-tight tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>{v}</b>
              <span className="text-sm text-muted">{label}</span>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Action href="#/review" icon="repeat" title={t('review')} sub={t('reviewSub')} count={due} />
        <Action href="#/mistakes" icon="alert" title={t('mistakes')} sub={t('mistakesSub')} count={mis} tone="text-sign-red" />
        <Action href="#/exam" icon="clock" title={t('exam')} sub={t('examSub')} tone="text-sign-green" />
        {Object.entries(C.info).map(([k, v]) => (
          <Action key={k} href={`#/i/${k}`} icon={k === 'novita' ? 'spark' : 'book'} title={pick(v)} sub={t(k === 'novita' ? 'novitaSub' : 'infoSub')} />
        ))}
      </section>

      {SECTIONS.map((sec) => (
        <section key={sec.it}>
          <h2 className="mb-4 text-xl font-bold tracking-tight">{S.lang === 'it' ? sec.it : sec.ru}{S.lang === 'both' && <span className="ml-2 font-normal text-muted">{sec.it}</span>}</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{sec.chs.map((id) => <ChapterCard key={id} id={id} />)}</div>
        </section>
      ))}
      <p className="text-sm text-muted">{t('bankInfo', { date: C.bank.date.split('-').reverse().join('/'), n: C.bank.count })}</p>
    </div>
  );
}
