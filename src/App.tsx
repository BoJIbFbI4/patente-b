import { useEffect, type ReactNode } from 'react';
import { Toast } from '@base-ui/react/toast';
import { useApp, useStats } from './app/state';
import { Icon, LangSwitch, Mastery, SignBadge, type IconName } from './components/ui';
import * as store from './lib/store';
import type { StrKey } from './lib/i18n';
import { Home } from './views/Home';
import { ChapterView } from './views/Chapter';
import { LessonView, InfoView } from './views/Lesson';
import { Play } from './views/Play';
import { Result } from './views/Result';
import { ReviewView, MistakesView } from './views/Review';
import { ExamView } from './views/Exam';
import { GlossaryView } from './views/Glossary';
import { SettingsView } from './views/Settings';

const NAV: [string, StrKey, IconName][] = [
  ['#/', 'home', 'home'],
  ['#/review', 'review', 'repeat'],
  ['#/mistakes', 'mistakes', 'alert'],
  ['#/exam', 'exam', 'clock'],
  ['#/glossary', 'glossary', 'words'],
  ['#/settings', 'settings', 'gear'],
];

function route(hash: string): { nav: string; ch: number; view: ReactNode } {
  let m: RegExpExecArray | null;
  if ((m = /^#\/c\/(\d+)$/.exec(hash))) return { nav: '', ch: +m[1], view: <ChapterView id={+m[1]} /> };
  if ((m = /^#\/l\/(\d+\.\d+)$/.exec(hash))) return { nav: '', ch: parseInt(m[1], 10), view: <LessonView subId={m[1]} /> };
  if ((m = /^#\/i\/(\w+)$/.exec(hash))) return { nav: '', ch: 0, view: <InfoView id={m[1]} /> };
  if (hash === '#/play') return { nav: '', ch: 0, view: <Play /> };
  if (hash === '#/result') return { nav: '', ch: 0, view: <Result /> };
  const views: Record<string, ReactNode> = {
    '#/review': <ReviewView />, '#/mistakes': <MistakesView />, '#/exam': <ExamView />, '#/glossary': <GlossaryView />, '#/settings': <SettingsView />,
  };
  if (views[hash]) return { nav: hash, ch: 0, view: views[hash] };
  return { nav: '#/', ch: 0, view: <Home /> };
}

function NavLinks({ current, vertical }: { current: string; vertical?: boolean }) {
  const { C, S, t, day } = useApp();
  const counts: Partial<Record<StrKey, number>> = { review: store.due(S, C.all, day).length, mistakes: store.mistakes(S, C.all).length };
  return (
    <>
      {NAV.map(([h, key, icon]) => (
        <a key={h} href={h} aria-current={current === h ? 'page' : undefined}
          className={`flex shrink-0 items-center gap-3 rounded-xl px-3 font-semibold text-muted transition hover:bg-raised hover:text-ink aria-[current=page]:bg-sign-blue/10 aria-[current=page]:text-sign-blue ${vertical ? 'min-h-10' : 'min-h-11'}`}>
          <Icon name={icon} />
          <span>{t(key)}</span>
          {!!counts[key] && <span className="ml-auto rounded-full bg-sign-red px-2 text-xs leading-5 font-bold text-white">{counts[key]}</span>}
        </a>
      ))}
    </>
  );
}

function SideChapter({ id, current }: { id: number; current: boolean }) {
  const { C, pick } = useApp();
  const c = C.chapterById.get(id)!;
  const st = useStats(C.byChapter.get(id)!);
  return (
    <a href={`#/c/${id}`} aria-current={current ? 'page' : undefined}
      className="grid grid-cols-[28px_1fr] items-center gap-x-3 gap-y-1 rounded-xl px-2 py-1.5 text-sm leading-snug transition hover:bg-raised aria-[current=page]:bg-sign-blue/10">
      <SignBadge n={id} className="size-7" />
      <span className="truncate">{pick(c)}</span>
      <Mastery {...st} label={pick(c)} className="col-start-2" />
    </a>
  );
}

const Brand = () => {
  const { t } = useApp();
  return (
    <a href="#/" className="flex items-center gap-3 font-bold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-9 rounded-[9px] shadow-sm" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--color-sign-blue)" />
        <rect x="3" y="3" width="26" height="26" rx="5.5" fill="none" stroke="#fff" strokeWidth="1.6" />
        <text x="16" y="23" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff" style={{ fontFamily: 'var(--font-display)' }}>B</text>
      </svg>
      <span className="text-lg">{t('appName')}</span>
    </a>
  );
};

export function App() {
  const { C, hash, ui, update } = useApp();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'l' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      update((s) => ({ ...s, lang: ({ it: 'ru', ru: 'both', both: 'it' } as const)[s.lang] }));
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const { nav, ch, view } = route(hash);
  useEffect(() => { document.documentElement.lang = ui; }, [ui]);
  return (
    <Toast.Provider limit={1}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[288px_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-line bg-surface px-4 pt-5 pb-8 lg:flex">
          <Brand />
          <LangSwitch className="self-start" />
          <nav className="grid gap-0.5"><NavLinks current={nav} vertical /></nav>
          <nav className="grid gap-0.5">{C.chapters.map((c) => <SideChapter key={c.id} id={c.id} current={ch === c.id} />)}</nav>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-xl lg:hidden" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
            <div className="flex items-center gap-3 px-6 pt-3 pb-2"><Brand /><LangSwitch className="ml-auto" /></div>
            <nav className="flex gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]"><NavLinks current={nav} /></nav>
          </header>
          <main className="mx-auto w-full max-w-5xl px-6 pt-7 pb-16 lg:px-10 lg:pt-10" style={{ paddingBottom: 'max(4rem, env(safe-area-inset-bottom))' }}>{view}</main>
        </div>
      </div>
      <Toast.Portal>
        <Toast.Viewport className="fixed bottom-6 left-1/2 z-50 w-80 -translate-x-1/2"><Toasts /></Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function Toasts() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast}
      className="rounded-2xl bg-ink px-5 py-3 text-center font-semibold text-canvas shadow-xl transition data-ending-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0">
      <Toast.Title />
    </Toast.Root>
  ));
}
