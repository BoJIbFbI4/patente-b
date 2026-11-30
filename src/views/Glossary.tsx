import { useState } from 'react';
import { useApp } from '../app/state';
import { Empty, SpeakButton } from '../components/ui';

export function GlossaryView() {
  const { C, S, t } = useApp();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const items = C.glossary.filter((x) => !needle || x.it.toLowerCase().includes(needle) || x.ru.toLowerCase().includes(needle));
  return (
    <div className="grid gap-6">
      <header><h1 className="text-3xl font-bold tracking-tight">{t('glossary')}</h1></header>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchGlossary')} autoComplete="off" autoCapitalize="off" spellCheck={false}
        className="min-h-12 w-full rounded-2xl bg-surface px-5 ring-1 ring-line outline-none focus:ring-2 focus:ring-sign-blue" />
      {items.length ? (
        <div className="grid gap-x-8 rounded-3xl bg-surface px-6 py-2 ring-1 ring-line md:grid-cols-2">
          {items.map((x) => (
            <div key={x.it} className="flex items-start gap-3 border-b border-line py-3">
              <div className="min-w-0 flex-1">
                <b lang="it">{x.it}</b>
                <div className="text-sign-blue">{x.ru}</div>
                {x.note && S.lang !== 'it' && <div className="mt-1 text-sm text-muted">{x.note}</div>}
              </div>
              <SpeakButton text={x.it} />
            </div>
          ))}
        </div>
      ) : <Empty>{t('notFound')}</Empty>}
    </div>
  );
}
