import { useState } from 'react';
import { Icon } from '../Icon';
import { QrCodeSvg, downloadQrPng } from '../QrCodeSvg';

const FIELDS = {
  alias: { label: 'Custom alias', type: 'text', placeholder: 'my-campaign', hint: 'Availability is checked only when a link is created.' },
  expiresAt: { label: 'Expiration date (optional)', type: 'date', hint: 'Leave empty so the link does not expire.' },
  maxClicks: { label: 'Maximum clicks', type: 'number', placeholder: 'Unlimited', hint: 'Leave empty for unlimited clicks.' },
};

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

function validate(type, value, badInput) {
  if (badInput) return 'Enter a complete, valid value.';
  if (!value) return '';
  if (type === 'alias' && !/^[a-zA-Z0-9_-]+$/.test(value)) return 'Only letters, numbers, hyphens, and underscores are allowed.';
  if (type === 'expiresAt' && value < tomorrow()) return 'Choose a future date.';
  if (type === 'maxClicks' && !/^[1-9]\d*$/.test(value)) return 'Enter a whole number of 1 or more.';
  return '';
}

function downloadSvg(svg, filename) {
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', '512');
  copy.setAttribute('height', '512');
  const url = URL.createObjectURL(new Blob([copy.outerHTML], { type: 'image/svg+xml' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const button = 'rounded-lg border border-outline bg-surface px-4 py-2 font-label text-label-md hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed';

// shortUrl stays empty until a real link exists, so QR downloads are never made for a made-up link
export function LinkOptionPanel({ type, value, inputRef, onSave, onClose, shortUrl = '' }) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');
  const field = FIELDS[type];

  const submit = (e) => {
    e.preventDefault();
    const next = draft.trim();
    const message = validate(type, next, inputRef.current?.validity.badInput);
    if (message) setError(message);
    else onSave(next);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
  };

  if (!field) {
    return (
      <div onKeyDown={onKeyDown} className="rounded-xl border border-accent/30 bg-surface-subtle p-4 flex flex-col items-center gap-3 text-center">
        {shortUrl ? (
          <div id="landing-qr">
            <QrCodeSvg value={shortUrl} className="w-36 h-36" />
          </div>
        ) : (
          <>
            <Icon name="qr_code_2" className="text-[64px] text-on-surface-subtle" />
            <p className="text-body-sm text-on-surface-muted">Your QR code will appear here once a short link is created. Link creation is not connected yet.</p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" disabled={!shortUrl} onClick={() => downloadQrPng(shortUrl, 'linkpulse-qr.png')} className={button}>Download PNG</button>
          <button type="button" disabled={!shortUrl} onClick={() => downloadSvg(document.querySelector('#landing-qr svg'), 'linkpulse-qr.svg')} className={button}>Download SVG</button>
          <button type="button" ref={inputRef} onClick={onClose} className={button}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} noValidate className="rounded-xl border border-accent/30 bg-surface-subtle p-4 flex flex-col gap-2">
      <label htmlFor="link-option" className="font-label text-label-md">{field.label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={inputRef}
          id="link-option"
          type={field.type}
          min={type === 'expiresAt' ? tomorrow() : type === 'maxClicks' ? 1 : undefined}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError('');
          }}
          placeholder={field.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby="link-option-help"
          className="flex-1 min-w-0 rounded-lg border border-outline bg-surface px-3 py-2 text-body-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
        <button type="submit" className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2 font-label text-label-md">Apply</button>
        <button type="button" onClick={() => onSave('')} className={button}>Clear</button>
      </div>
      <p id="link-option-help" role="status" className={`text-label-sm ${error ? 'text-error' : 'text-on-surface-subtle'}`}>{error || field.hint}</p>
    </form>
  );
}
