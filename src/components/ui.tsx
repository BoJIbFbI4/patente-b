import { Fragment, useMemo, type ReactNode } from 'react';
import { Meter } from '@base-ui/react/meter';
import { Popover } from '@base-ui/react/popover';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Toggle } from '@base-ui/react/toggle';
import { useApp } from '../app/state';
import type { Lang, Term } from '../lib/types';

const PATHS = {
  home: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6',
  check: 'M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM8 12l3 3 5-6',
  clock: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',
  repeat: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
  alert: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  words: 'M4 6h10M9 6v12M14 13l3-7 3 7M15 11h4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15l1.1 1.9-2 3.4-2.2-.2a8 8 0 0 1-2 1.2L13.4 23h-2.8l-.9-1.7a8 8 0 0 1-2-1.2l-2.2.2-2-3.4L4.6 15a8 8 0 0 1 0-2.4L3.5 10.7l2-3.4 2.2.2a8 8 0 0 1 2-1.2L10.6 4h2.8l.9 2.3a8 8 0 0 1 2 1.2l2.2-.2 2 3.4-1.1 1.9a8 8 0 0 1 0 2.4z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  speak: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  x: 'M6 6l12 12M18 6L6 18',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
} as const;
export type IconName = keyof typeof PATHS;

export const Icon = ({ name, className = 'size-5' }: { name: IconName; className?: string }) => (
  <svg className={`shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

// Each chapter's number sits in the shape of the Italian sign family it covers.
type Shape = 'tri' | 'ring' | 'disc' | 'yield' | 'info' | 'panel' | 'light' | 'motorway' | 'work';
const SHAPES: Record<number, Shape> = {
  1: 'info', 2: 'tri', 3: 'ring', 4: 'disc', 5: 'yield', 6: 'panel', 7: 'light', 8: 'info', 9: 'work', 10: 'panel',
  11: 'ring', 12: 'info', 13: 'disc', 14: 'tri', 15: 'ring', 16: 'disc', 17: 'motorway', 18: 'light', 19: 'disc',
  20: 'info', 21: 'tri', 22: 'info', 23: 'info', 24: 'motorway', 25: 'info',
};

export function SignBadge({ n, className = 'size-12' }: { n: number; className?: string }) {
  const shape = SHAPES[n] ?? 'info';
  const txt = (fill: string, y = 33, size = n > 9 ? 19 : 22) => (
    <text x="24" y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={fill} style={{ fontFamily: 'var(--font-display)' }}>{n}</text>
  );
  const body: Record<Shape, ReactNode> = {
    tri: <><path d="M24 4 L45 42 H3 Z" fill="#fff" stroke="var(--color-sign-red)" strokeWidth="5" strokeLinejoin="round" />{txt('#16202a', 37, n > 9 ? 15 : 18)}</>,
    yield: <><path d="M3 7 H45 L24 44 Z" fill="#fff" stroke="var(--color-sign-red)" strokeWidth="5" strokeLinejoin="round" />{txt('#16202a', 27, n > 9 ? 15 : 18)}</>,
    ring: <><circle cx="24" cy="24" r="20" fill="#fff" stroke="var(--color-sign-red)" strokeWidth="6" />{txt('#16202a')}</>,
    disc: <><circle cx="24" cy="24" r="21" fill="var(--color-sign-blue)" stroke="#fff" strokeWidth="2" />{txt('#fff')}</>,
    info: <><rect x="3" y="3" width="42" height="42" rx="8" fill="var(--color-sign-blue)" /><rect x="6.5" y="6.5" width="35" height="35" rx="5" fill="none" stroke="#fff" strokeWidth="2" />{txt('#fff')}</>,
    motorway: <><rect x="3" y="3" width="42" height="42" rx="8" fill="var(--color-sign-green)" /><rect x="6.5" y="6.5" width="35" height="35" rx="5" fill="none" stroke="#fff" strokeWidth="2" />{txt('#fff')}</>,
    panel: <><rect x="3" y="9" width="42" height="30" rx="4" fill="#fff" stroke="#16202a" strokeWidth="3" />{txt('#16202a', 32)}</>,
    light: <><rect x="10" y="2" width="28" height="44" rx="9" fill="#16202a" /><circle cx="24" cy="12" r="4" fill="var(--color-sign-red)" /><circle cx="24" cy="36" r="4" fill="var(--color-sign-green)" />{txt('#fff', 30, n > 9 ? 14 : 16)}</>,
    work: <><path d="M24 4 L45 42 H3 Z" fill="var(--color-sign-yellow)" stroke="var(--color-sign-red)" strokeWidth="5" strokeLinejoin="round" />{txt('#16202a', 37, n > 9 ? 15 : 18)}</>,
  };
  return <svg viewBox="0 0 48 48" className={`shrink-0 drop-shadow-sm ${className}`} aria-hidden="true">{body[shape]}</svg>;
}

type BtnTone = 'primary' | 'quiet' | 'ghost' | 'go' | 'stop';
const TONES: Record<BtnTone, string> = {
  primary: 'bg-sign-blue text-white hover:brightness-110 shadow-sm shadow-sign-blue/25',
  go: 'bg-sign-green text-white hover:brightness-110 shadow-sm shadow-sign-green/25',
  stop: 'bg-sign-red text-white hover:brightness-110',
  quiet: 'bg-surface text-ink ring-1 ring-line hover:bg-raised',
  ghost: 'text-sign-blue hover:bg-sign-blue/8',
};
export const btn = (tone: BtnTone = 'primary', extra = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold transition select-none active:scale-[.98] disabled:pointer-events-none disabled:opacity-40 ${TONES[tone]} ${extra}`;

export function Mastery({ total, known, mastered, label, className = '' }: { total: number; known: number; mastered: number; label: string; className?: string }) {
  const pct = (v: number) => (total ? (100 * v) / total : 0);
  return (
    <Meter.Root value={pct(mastered)} aria-label={label} className={className}>
      <Meter.Track className="relative block h-1.5 overflow-hidden rounded-full bg-line">
        <span className="absolute inset-y-0 left-0 rounded-full bg-sign-green/35" style={{ width: `${pct(known)}%` }} />
        <Meter.Indicator className="absolute inset-y-0 left-0 rounded-full bg-sign-green transition-[width] duration-500" />
      </Meter.Track>
    </Meter.Root>
  );
}

export function LangSwitch({ className = '' }: { className?: string }) {
  const { S, update, t } = useApp();
  const opts: [Lang, string][] = [['it', 'IT'], ['ru', 'RU'], ['both', 'IT+RU']];
  return (
    <ToggleGroup
      value={[S.lang]}
      onValueChange={(v) => { if (v[0]) update((s) => ({ ...s, lang: v[0] as Lang })); }}
      aria-label={t('langLabel')}
      className={`inline-flex rounded-full bg-raised p-1 ring-1 ring-line ${className}`}
    >
      {opts.map(([v, label]) => (
        <Toggle key={v} value={v} className="min-h-9 min-w-12 rounded-full px-3 text-sm font-bold text-muted transition data-pressed:bg-sign-blue data-pressed:text-white data-pressed:shadow-sm">
          {label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  const { S, speak, t } = useApp();
  if (!S.tts || typeof speechSynthesis === 'undefined') return null;
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); speak(text); }} aria-label={t('speak')}
      className={`inline-grid size-9 place-items-center rounded-full align-middle text-sign-blue hover:bg-sign-blue/10 ${className}`}>
      <Icon name="speak" />
    </button>
  );
}

const md = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i} className="font-semibold">{part}</b> : <Fragment key={i}>{part}</Fragment>));

/** Content text in the chosen language; in IT+RU mode the Russian sits under the Italian. */
export function Bi({ it, ru, className = '', as: Tag = 'div' }: { it: string; ru?: string; className?: string; as?: 'div' | 'li' | 'span' }) {
  const { S } = useApp();
  if (S.lang === 'it' || !ru) return <Tag className={className} lang="it">{md(it)}</Tag>;
  if (S.lang === 'ru') return <Tag className={className}>{md(ru)}</Tag>;
  return (
    <Tag className={className}>
      <span lang="it" className="block">{md(it)}</span>
      <span className="mt-1 block border-l-2 border-sign-blue/40 pl-3 text-[.94em] text-muted">{md(ru)}</span>
    </Tag>
  );
}

// Glossary terms inside Italian text become tappable: a popover gives the Russian and lets her hear the word.
function useTermMatcher() {
  const { C } = useApp();
  return useMemo(() => {
    const byKey = new Map<string, Term>();
    for (const g of C.glossary) if (g.it.length > 3) byKey.set(g.it.toLowerCase(), g);
    const keys = [...byKey.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { re: new RegExp(`(?<![\\p{L}])(${keys.join('|')})(?![\\p{L}])`, 'giu'), byKey };
  }, [C.glossary]);
}

function TermPop({ term, children }: { term: Term; children: ReactNode }) {
  const { S } = useApp();
  return (
    <Popover.Root>
      <Popover.Trigger className="cursor-help rounded-sm underline decoration-sign-blue/45 decoration-dotted decoration-2 underline-offset-4 hover:bg-sign-blue/8" onClick={(e) => e.stopPropagation()}>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} className="z-50">
          <Popover.Popup className="max-w-xs origin-[var(--transform-origin)] rounded-2xl bg-surface p-4 text-base font-normal shadow-xl ring-1 ring-line transition data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <div className="flex items-center gap-2">
              <Popover.Title className="font-semibold" lang="it">{term.it}</Popover.Title>
              <SpeakButton text={term.it} className="ml-auto" />
            </div>
            <Popover.Description className="text-sign-blue">{term.ru}</Popover.Description>
            {term.note && S.lang !== 'it' && <p className="mt-2 text-sm text-muted">{term.note}</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Italian text with glossary terms tappable and, optionally, trap words highlighted. */
export function ItalianText({ text, traps, terms = true }: { text: string; traps?: (s: string) => { t: string; trap: boolean }[]; terms?: boolean }) {
  const { re, byKey } = useTermMatcher();
  const out: ReactNode[] = [];
  let last = 0;
  const plain = (s: string, key: string) =>
    traps ? traps(s).map((p, i) => (p.trap ? <mark key={`${key}-${i}`} className="rounded bg-sign-yellow/35 px-0.5 text-inherit">{p.t}</mark> : <Fragment key={`${key}-${i}`}>{p.t}</Fragment>)) : s;
  if (terms) for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(<Fragment key={`p${last}`}>{plain(text.slice(last, m.index), `p${last}`)}</Fragment>);
    out.push(<TermPop key={`t${m.index}`} term={byKey.get(m[0].toLowerCase())!}>{plain(m[0], `t${m.index}`)}</TermPop>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(<Fragment key={`p${last}`}>{plain(text.slice(last), `p${last}`)}</Fragment>);
  return <>{out}</>;
}

export const Card = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <div className={`rounded-2xl bg-surface ring-1 ring-line ${className}`}>{children}</div>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-muted">{children}</div>
);
