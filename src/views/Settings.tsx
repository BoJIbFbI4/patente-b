import { useState, type ReactNode } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Switch } from '@base-ui/react/switch';
import { Toast } from '@base-ui/react/toast';
import { useApp } from '../app/state';
import { btn } from '../components/ui';
import * as store from '../lib/store';

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-3 rounded-3xl bg-surface p-6 ring-1 ring-line"><h2 className="text-lg font-bold">{title}</h2>{children}</section>
);

function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <RadioGroup value={value} onValueChange={(v) => onChange(v as T)} aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, l]) => (
        <Radio.Root key={v} value={v} className="min-h-11 rounded-full px-4 font-semibold ring-1 ring-line transition data-checked:bg-sign-blue data-checked:text-white data-checked:ring-sign-blue">
          {l}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

export function SettingsView() {
  const { C, S, t, update, setRun } = useApp();
  const toast = Toast.useToastManager();
  const [code, setCode] = useState(() => store.exportCode(S));
  const say = (title: string) => toast.add({ title, timeout: 2200 });

  return (
    <div className="grid max-w-3xl gap-5">
      <header><h1 className="text-3xl font-bold tracking-tight">{t('settings')}</h1></header>
      <Panel title={t('settingsLang')}>
        <Choice label={t('settingsLang')} value={S.lang} onChange={(lang) => update((s) => ({ ...s, lang }))}
          options={[['it', 'Italiano'], ['ru', 'Русский'], ['both', 'Italiano + Русский']]} />
      </Panel>
      <Panel title={t('settingsTrans')}>
        <p className="text-sm text-muted">{t('transHelp')}</p>
        <Choice label={t('settingsTrans')} value={S.trans} onChange={(trans) => update((s) => ({ ...s, trans }))}
          options={[['tap', t('transTap')], ['always', t('transAlways')], ['off', t('transOff')]]} />
      </Panel>
      <Panel title={t('settingsTts')}>
        <label className="flex items-center gap-3">
          <Switch.Root checked={S.tts} onCheckedChange={(tts) => update((s) => ({ ...s, tts }))} className="relative h-7 w-12 rounded-full bg-line transition data-checked:bg-sign-green">
            <Switch.Thumb className="absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition data-checked:translate-x-5" />
          </Switch.Root>
          {S.tts ? t('on') : t('off')}
        </label>
      </Panel>
      <Panel title={t('backup')}>
        <p className="text-sm text-muted">{t('backupHelp')}</p>
        <textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} className="min-h-24 w-full rounded-xl bg-raised p-3 font-mono text-xs break-all ring-1 ring-line" />
        <div className="flex flex-wrap gap-2">
          <button className={btn('quiet')} onClick={() => { const c = store.exportCode(S); setCode(c); navigator.clipboard?.writeText(c).then(() => say(t('copied')), () => undefined); }}>{t('copy')}</button>
          <button className={btn('quiet')} onClick={() => { const st = store.importCode(code); if (!st) return say(t('badCode')); update(() => st); say(t('restored')); }}>{t('restore')}</button>
        </div>
      </Panel>
      <Panel title={t('reset')}>
        <AlertDialog.Root>
          <AlertDialog.Trigger className={btn('stop', 'justify-self-start')}>{t('reset')}</AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="absolute inset-0 min-h-dvh bg-ink/60 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
            <AlertDialog.Popup className="fixed top-1/2 left-1/2 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-surface p-6 shadow-2xl transition data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <AlertDialog.Title className="text-lg font-bold">{t('reset')}</AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-muted">{t('resetConfirm')}</AlertDialog.Description>
              <div className="mt-6 flex justify-end gap-2">
                <AlertDialog.Close className={btn('quiet')}>{t('close')}</AlertDialog.Close>
                <AlertDialog.Close className={btn('stop')} onClick={() => { update((s) => ({ ...store.defaults(), lang: s.lang, trans: s.trans, tts: s.tts, examItalianOnly: s.examItalianOnly })); setRun(null); say(t('resetDone')); }}>{t('reset')}</AlertDialog.Close>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </Panel>
      <Panel title={t('sources')}>
        <p className="text-sm">{t('bankInfo', { date: C.bank.date.split('-').reverse().join('/'), n: C.bank.count })}</p>
        <p className="text-sm text-muted">{t('credits')}</p>
      </Panel>
    </div>
  );
}
