import { useEffect } from 'react';
import { useLinks } from '../context/LinksContext';
import { Icon } from './Icon';
import { QrCodeSvg, downloadQrPng } from './QrCodeSvg';

export function QrCodeModal() {
  const { qrTarget, closeQrModal, showToast } = useLinks();

  useEffect(() => {
    if (!qrTarget) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeQrModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrTarget, closeQrModal]);

  if (!qrTarget) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-primary/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQrModal();
      }}
    >
      <div className="w-full max-w-[420px] rounded-2xl border border-outline bg-surface shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-tint-blue text-ink-blue flex items-center justify-center shrink-0">
              <Icon name="qr_code_2" className="text-body-lg" />
            </div>
            <h2 id="qr-modal-title" className="font-headline text-headline-sm text-on-surface">
              QR Code
            </h2>
          </div>
          <button
            type="button"
            onClick={closeQrModal}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg hover:bg-surface-muted text-on-surface-muted hover:text-on-surface flex items-center justify-center"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center gap-5">
          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-mono-md text-on-surface">{qrTarget.shortUrl}</span>
            <span className="font-body text-body-sm text-on-surface-subtle max-w-[320px] truncate">
              {qrTarget.destination}
            </span>
          </div>

          <div className="rounded-xl border border-outline bg-surface p-5 lp-card-shadow">
            <QrCodeSvg value={qrTarget.shortUrl} className="w-48 h-48" />
          </div>

          <div className="w-full pt-2 border-t border-outline flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeQrModal}
              className="rounded-lg border border-outline bg-surface hover:bg-surface-muted px-4 py-2.5 font-label text-label-md text-on-surface transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                downloadQrPng(qrTarget.shortUrl, `${qrTarget.slug}-qr.png`);
                showToast('QR code downloaded');
              }}
              className="inline-flex items-center gap-2 rounded-lg lp-gradient-btn text-on-primary px-5 py-2.5 font-label text-label-md"
            >
              <Icon name="download" className="text-body-md" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
