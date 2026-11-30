import { Switch } from '@base-ui/react/switch';
import { useApp } from '../app/state';
import { Icon, btn } from '../components/ui';
import { EXAM } from '../lib/session';

const fmt = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

export function ExamView() {
  const { S, t, ui, update, startRun } = useApp();
  const hist = S.exams.slice().reverse();
  const lastFive = S.exams.slice(-5);
  return (
    <div className="grid gap-6">
      <header><h1 className="text-3xl font-bold tracking-tight">{t('exam')}</h1></header>
      <div className="grid gap-6 rounded-3xl bg-surface p-7 ring-1 ring-line md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="mb-4 flex gap-6" style={{ fontFamily: 'var(--font-display)' }}>
            {[[EXAM.questions, 'V/F'], [EXAM.minutes, 'min'], [EXAM.maxErrors, 'max ✗']].map(([v, l]) => (
              <div key={l}><b className="block text-4xl font-bold">{v}</b><span className="text-sm text-muted">{l}</span></div>
            ))}
          </div>
          <p className="max-w-prose text-muted">{t('examIntro')}</p>
          <label className="mt-4 flex items-center gap-3 font-semibold">
            <Switch.Root checked={S.examItalianOnly} onCheckedChange={(v) => update((s) => ({ ...s, examItalianOnly: v }))}
              className="relative h-7 w-12 rounded-full bg-line transition data-checked:bg-sign-green">
              <Switch.Thumb className="absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition data-checked:translate-x-5" />
            </Switch.Root>
            {t('examItalianOnly')}
          </label>
        </div>
        <button className={btn('go', 'min-h-14 px-7 text-lg')} onClick={() => startRun('exam')}><Icon name="clock" />{t('examStart')}</button>
      </div>
      {!!hist.length && (
        <section className="grid gap-3">
          <h2 className="text-xl font-bold tracking-tight">{t('examHistory')}</h2>
          {lastFive.length > 1 && (
            <div className="flex items-end gap-2 rounded-2xl bg-surface p-5 ring-1 ring-line" aria-hidden="true">
              {lastFive.map((e) => (
                <div key={e.at} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`w-full rounded-t-lg ${e.passed ? 'bg-sign-green' : 'bg-sign-red'}`} style={{ height: `${12 + 8 * (e.total - e.errors) / 3}px` }} />
                  <span className="text-xs text-muted tabular-nums">{e.errors}✗</span>
                </div>
              ))}
            </div>
          )}
          <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <table className="w-full text-left">
              <thead className="text-sm text-muted"><tr>{[t('examDate'), t('examErrors'), t('examTime'), ''].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {hist.map((e) => (
                  <tr key={e.at} className="border-t border-line">
                    <td className="px-5 py-3">{new Date(e.at).toLocaleString(ui === 'it' ? 'it-IT' : 'ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="px-5 py-3 tabular-nums">{e.errors}/{e.total}</td>
                    <td className="px-5 py-3 tabular-nums">{fmt(e.secs)}</td>
                    <td className={`px-5 py-3 font-bold ${e.passed ? 'text-sign-green' : 'text-sign-red'}`}>{e.passed ? t('passed') : t('failed')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
