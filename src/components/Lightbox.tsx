import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useApp } from '../app/state';
import { figUrl } from '../lib/content';
import { Icon } from './ui';

export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  const { t } = useApp();
  return (
    <Dialog.Root open={!!src} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        {/* absolute, not fixed: iOS 26 Safari shows content under its toolbars */}
        <Dialog.Backdrop className="absolute inset-0 min-h-dvh bg-ink/80 backdrop-blur-sm transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 grid max-h-[88dvh] w-[min(92vw,56rem)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl bg-white p-6 shadow-2xl transition data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <Dialog.Title className="sr-only">{t('enlarge')}</Dialog.Title>
          {src && <img src={src} alt="" className="max-h-[78dvh] w-full object-contain [touch-action:pinch-zoom]" />}
          <Dialog.Close className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-black/5 text-black hover:bg-black/10" aria-label={t('close')}><Icon name="x" /></Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** An official figure that opens full size when tapped. */
export function Figure({ fig, alt = '', className, lazy }: { fig: string; alt?: string; className: string; lazy?: boolean }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={alt ? undefined : t('enlarge')} className={`grid place-items-center bg-white ring-1 ring-line ${className}`}>
        <img src={figUrl(fig)} alt={alt} loading={lazy ? 'lazy' : undefined} className="max-h-full max-w-full object-contain" />
      </button>
      <Lightbox src={open ? figUrl(fig) : null} onClose={() => setOpen(false)} />
    </>
  );
}
