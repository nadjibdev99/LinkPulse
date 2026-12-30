import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../Icon';
import { LinkOptionPanel } from './LinkOptionPanel';

const EXAMPLE_URL = 'https://acme.dev/docs/v3/webhooks/signature-verification';
const OPTIONS = [
  { key: 'alias', icon: 'edit', title: 'Custom alias', empty: 'Optional', tint: 'bg-tint-blue text-ink-blue' },
  { key: 'expiresAt', icon: 'calendar_today', title: 'Expiration date', empty: 'Optional', tint: 'bg-tint-violet text-ink-violet' },
  { key: 'maxClicks', icon: 'bar_chart', title: 'Click limit', empty: 'Unlimited', tint: 'bg-tint-cyan text-ink-cyan' },
  { key: 'qr', icon: 'qr_code_2', title: 'QR code', empty: 'SVG & PNG', tint: 'bg-tint-blue text-ink-blue' },
];
const FLOATING = [
  { icon: 'check_circle', title: 'Link created', text: 'Successfully', tint: 'text-success', pos: 'xl:-left-28 xl:top-10', time: '5s' },
  { icon: 'bar_chart', title: 'Analytics', text: 'More clicks', tint: 'text-accent-violet', pos: 'xl:-right-28 xl:top-4', time: '6.5s' },
  { icon: 'qr_code_2', title: 'QR ready', text: 'SVG & PNG', tint: 'text-accent', pos: 'xl:-right-24 xl:-bottom-8', time: '5.8s' },
];

export function UrlShortener() {
  const [url, setUrl] = useState('');
  const [notice, setNotice] = useState('');
  const [options, setOptions] = useState({ alias: '', expiresAt: '', maxClicks: '' });
  const [openKey, setOpenKey] = useState(null);
  const inputRef = useRef(null);
  const cardRefs = useRef({});

  const toggle = (key) => {
    // Render the panel right away: the date picker only opens during the click itself
    flushSync(() => setOpenKey(openKey === key ? null : key));
    inputRef.current?.focus();
    if (key === 'expiresAt') {
      try {
        inputRef.current?.showPicker?.();
      } catch {
        // The field is focused, so the date can still be typed
      }
    }
  };
  const close = () => {
    cardRefs.current[openKey]?.focus();
    setOpenKey(null);
  };

  const copy = async (text, message) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(message);
    } catch {
      setNotice('Your browser blocked clipboard access.');
    }
  };
  const paste = async () => {
    try {
      setUrl(await navigator.clipboard.readText());
      setNotice('');
    } catch {
      setNotice('Could not paste. Press Ctrl+V in the field.');
    }
  };
  // No shortening backend yet: validate only, never invent a result
  const submit = (e) => {
    e.preventDefault();
    setNotice(
      /^https?:\/\/\S+\.\S+$/i.test(url.trim())
        ? 'Shortening is not connected yet, so no link was created.'
        : 'Enter a full URL starting with http:// or https://.',
    );
  };

  return (
    <div className="relative mt-9 w-full max-w-[760px]">
      <div className="bg-surface border border-outline rounded-2xl p-3 sm:p-4 lp-auth-card-shadow flex flex-col gap-3 text-left transition-transform hover:-translate-y-0.5">
        <form onSubmit={submit} noValidate className="flex flex-col sm:flex-row gap-2">
          <label className="flex-1 min-w-0 flex items-center gap-2 rounded-xl border border-outline bg-surface-subtle px-3 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <Icon name="link" className="text-body-lg text-on-surface-subtle" />
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={EXAMPLE_URL} aria-label="Long URL" className="w-full min-w-0 bg-transparent py-3 text-body-sm focus:outline-none" />
          </label>
          <button type="button" onClick={paste} className="rounded-xl border border-outline px-4 py-2.5 font-label text-label-md hover:bg-surface-muted">Paste</button>
          <button type="submit" className="lp-gradient-btn text-on-primary rounded-xl px-6 py-2.5 font-label text-label-lg">Shorten</button>
        </form>
        <p role="status" className="font-label text-label-sm text-ink-blue empty:hidden">{notice}</p>
        <div className="flex items-center gap-3 rounded-xl bg-surface-subtle border border-outline px-3 py-2">
          <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
          <span className="font-mono text-mono-sm shrink-0">lp.sh/webhooks-v3</span>
          <span className="hidden sm:block truncate text-label-sm text-on-surface-subtle">{EXAMPLE_URL}</span>
          <span className="ml-auto rounded-full bg-tint-blue text-ink-blue px-2 py-0.5 text-label-sm">Example</span>
          <button type="button" onClick={() => copy('lp.sh/webhooks-v3', 'Example text copied. It is not a working link.')} aria-label="Copy example" className="flex text-on-surface-muted hover:text-accent">
            <Icon name="content_copy" className="text-body-md" />
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {OPTIONS.map((o) => {
            const value = options[o.key];
            const open = openKey === o.key;
            return (
              <button
                key={o.key}
                ref={(el) => {
                  cardRefs.current[o.key] = el;
                }}
                type="button"
                onClick={() => toggle(o.key)}
                aria-expanded={open}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-left cursor-pointer lp-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  open ? 'border-accent bg-tint-blue ring-2 ring-accent/20' : value ? 'border-accent/60 bg-tint-blue' : 'border-outline bg-surface'
                }`}
              >
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${o.tint}`}><Icon name={o.icon} className="text-body-md" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-label text-label-sm">{o.title}</span>
                  <span className={`block text-[11px] truncate ${value ? 'text-ink-blue font-semibold' : 'text-on-surface-subtle'}`}>{value || o.empty}</span>
                </span>
                {value && <Icon name="check_circle" className="text-body-md text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
        {openKey && (
          <LinkOptionPanel
            key={openKey}
            type={openKey}
            value={options[openKey] ?? ''}
            inputRef={inputRef}
            onSave={(value) => {
              setOptions((current) => ({ ...current, [openKey]: value }));
              close();
            }}
            onClose={close}
          />
        )}
      </div>
      {/* Decorative: a row below the card, floating around it on wide screens */}
      <div aria-hidden="true" className="mt-4 flex flex-wrap justify-center gap-3 xl:contents">
        {FLOATING.map((f, i) => (
          <div key={f.title} style={{ '--duration': f.time, '--delay': `${400 + i * 150}ms` }} className={`lp-float xl:absolute ${f.pos} flex items-center gap-2 rounded-xl bg-surface border border-outline px-3 py-2 lp-tooltip-shadow text-left`}>
            <Icon name={f.icon} className={`text-headline-md ${f.tint}`} />
            <span>
              <span className="block font-label text-label-md">{f.title}</span>
              <span className="block text-[11px] text-on-surface-subtle">{f.text}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
