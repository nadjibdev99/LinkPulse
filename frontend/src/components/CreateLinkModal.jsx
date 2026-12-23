import { useEffect, useRef, useState } from 'react';
import { useLinks } from '../context/LinksContext';
import { Icon } from './Icon';

export function CreateLinkModal() {
  const { createOpen, closeCreateModal, addLink, copyText, openQrModal } = useLinks();
  const [destination, setDestination] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const expiresRef = useRef(null);
  const [expiresAt, setExpiresAt] = useState('');
  const [maxClicks, setMaxClicks] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [createdLink, setCreatedLink] = useState(null);

  useEffect(() => {
    if (!createOpen) {
      setDestination('');
      setCustomSlug('');
      setExpiresAt('');
      setMaxClicks('');
      setErrors({});
      setServerError(null);
      setSaving(false);
      setCreatedLink(null);
    }
  }, [createOpen]);

  useEffect(() => {
    if (!createOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) closeCreateModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [createOpen, saving, closeCreateModal]);

  if (!createOpen) return null;

  const validate = () => {
    const next = {};
    const urlTrimmed = destination.trim();
    if (!urlTrimmed || !/^https?:\/\/.+\..+/i.test(urlTrimmed)) {
      next.destination = 'Please enter a valid URL starting with https:// or http://.';
    }
    if (customSlug.trim() && !/^[a-zA-Z0-9_-]+$/.test(customSlug.trim())) {
      next.customSlug = 'Only letters, numbers, hyphens, and underscores are allowed.';
    }
    if (expiresAt.trim()) {
      const parsed = Date.parse(expiresAt.trim());
      if (Number.isNaN(parsed) || parsed <= Date.now()) {
        next.expiresAt = 'Must be a future date.';
      }
    }
    if (maxClicks !== '' && (Number.isNaN(Number(maxClicks)) || Number(maxClicks) < 1)) {
      next.maxClicks = 'Must be at least 1 click.';
    }
    return next;
  };
  
  

  const handleSubmit = (e) => {
    e.preventDefault();
    setServerError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setTimeout(() => {
      const result = addLink({ destination, customSlug, expiresAt, maxClicks });
      setSaving(false);
      if (result.error === 'conflict') {
        setServerError({
          title: 'Custom slug is already taken',
          slug: result.slug,
        });
        return;
      }
      setCreatedLink(result.link);
    }, 650);
  };
  
  const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);

const minDate = [
  tomorrow.getFullYear(),
  String(tomorrow.getMonth() + 1).padStart(2, '0'),
  String(tomorrow.getDate()).padStart(2, '0'),
].join('-');

  return (
    <div
      className="fixed inset-0 z-40 bg-primary/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) closeCreateModal();
      }}
    >
      <div className="w-full max-w-[540px] rounded-2xl border border-outline bg-surface shadow-2xl overflow-hidden">
        {createdLink ? (
          <>
            <div className="px-6 pt-5 flex justify-end">
              <button
                type="button"
                onClick={closeCreateModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg hover:bg-surface-muted text-on-surface-muted hover:text-on-surface flex items-center justify-center"
              >
                <Icon name="close" className="text-body-lg" />
              </button>
            </div>

            <div className="px-6 pb-6 pt-1 flex flex-col items-center text-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-tint-green text-ink-green flex items-center justify-center">
                <Icon name="check_circle" className="text-headline-lg" />
              </div>

              <div className="flex flex-col gap-1">
                <h2 id="create-modal-title" className="font-headline text-headline-sm text-on-surface">
                  Your short link is ready!
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Share it anywhere and track every click in real time.
                </p>
              </div>

              <div className="w-full rounded-xl border border-outline bg-surface-subtle p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg lp-gradient-bg text-on-primary flex items-center justify-center shrink-0">
                    <Icon name="link" className="text-body-md" />
                  </div>
                  <span className="font-mono text-mono-md text-on-surface truncate">
                    {createdLink.shortUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(`https://${createdLink.shortUrl}`, createdLink.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-3 py-1.5 font-label text-label-md text-on-surface transition-colors"
                >
                  <Icon name="content_copy" className="text-body-sm" />
                  <span>Copy</span>
                </button>
              </div>

              <div className="w-full pt-2 border-t border-outline flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const link = createdLink;
                    closeCreateModal();
                    openQrModal(link);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-4 py-2.5 font-label text-label-md text-on-surface transition-colors"
                >
                  <Icon name="qr_code" className="text-body-md" />
                  <span>View QR code</span>
                </button>
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="rounded-lg lp-gradient-btn text-on-primary px-5 py-2.5 font-label text-label-md"
                >
                  Done
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="px-6 py-5 border-b border-outline flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-tint-blue text-ink-blue flex items-center justify-center shrink-0">
                  <Icon name="add_link" className="text-body-lg" />
                </div>
                <h2 id="create-modal-title" className="font-headline text-headline-sm text-on-surface">
                  Create a new link
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={closeCreateModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg hover:bg-surface-muted text-on-surface-muted hover:text-on-surface disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                <Icon name="close" className="text-body-lg" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="p-6 flex flex-col gap-5">
              {serverError && (
                <div
                  role="alert"
                  className="rounded-lg border border-error/25 bg-error-subtle px-4 py-3 flex items-start gap-2.5 text-on-error-subtle"
                >
                  <Icon name="warning" className="text-body-lg text-error shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-on-error-subtle">
                      {serverError.title}
                    </span>
                    <span className="font-body text-body-sm text-on-error-subtle/90">
                      Another link already uses{' '}
                      <span className="font-mono">lp.sh/{serverError.slug}</span>. Try a different
                      slug or leave it empty.
                    </span>
                  </div>
                </div>
              )}

              {/* Destination URL */}
              <div className={`flex flex-col gap-1.5 ${saving ? 'opacity-70' : ''}`}>
                <label htmlFor="create-dest-url" className="font-label text-label-md text-on-surface">
                  Destination URL <span className="text-error">*</span>
                </label>
                <input
                  id="create-dest-url"
                  type="url"
                  disabled={saving}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="https://example.com/your-long-url"
                  aria-invalid={Boolean(errors.destination)}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:ring-2 ${
                    errors.destination
                      ? 'border-error bg-error-subtle/30 focus:border-error focus:ring-error/20'
                      : saving
                        ? 'border-outline bg-surface-subtle text-on-surface-muted cursor-not-allowed'
                        : 'border-outline bg-surface focus:border-accent focus:ring-accent/20'
                  }`}
                />
                {errors.destination && (
                  <p className="font-label text-label-sm text-error flex items-center gap-1">
                    <Icon name="error" className="text-body-sm" />
                    <span>{errors.destination}</span>
                  </p>
                )}
              </div>

              {/* Custom Slug */}
              <div className={`flex flex-col gap-1.5 ${saving ? 'opacity-70' : ''}`}>
                <label htmlFor="create-custom-slug" className="font-label text-label-md text-on-surface">
                  Custom slug{' '}
                  <span className="font-body text-on-surface-subtle font-normal">(optional)</span>
                </label>
                <div
                  className={`flex items-stretch rounded-lg border overflow-hidden focus-within:ring-2 ${
                    errors.customSlug || serverError
                      ? 'border-error bg-error-subtle/30 focus-within:ring-error/20'
                      : saving
                        ? 'border-outline bg-surface-subtle'
                        : 'border-outline focus-within:border-accent focus-within:ring-accent/20'
                  }`}
                >
                  <span
                    className={`bg-surface-subtle border-r px-3.5 py-2.5 font-mono text-mono-md text-on-surface-muted flex items-center shrink-0 ${
                      errors.customSlug || serverError ? 'border-error/40' : 'border-outline'
                    }`}
                  >
                    lp.sh/
                  </span>
                  <input
                    id="create-custom-slug"
                    type="text"
                    disabled={saving}
                    value={customSlug}
                    onChange={(e) => setCustomSlug(e.target.value)}
                    placeholder="my-custom-slug"
                    aria-invalid={Boolean(errors.customSlug || serverError)}
                    className="flex-1 min-w-0 border-0 bg-transparent px-3.5 py-2.5 font-mono text-mono-md text-on-surface placeholder:text-on-surface-subtle focus:ring-0 focus:outline-none disabled:cursor-not-allowed"
                  />
                </div>
                {errors.customSlug ? (
                  <p className="font-label text-label-sm text-error flex items-center gap-1">
                    <Icon name="error" className="text-body-sm" />
                    <span>{errors.customSlug}</span>
                  </p>
                ) : (
                  <p className="font-label text-label-sm text-on-surface-subtle">
                    Leave empty to generate a random short link.
                  </p>
                )}
              </div>

              {/* Expiration & Max Clicks */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${saving ? 'opacity-70' : ''}`}>
               <div className="flex flex-col gap-1.5">
  <label
    htmlFor="create-expiration"
    className="font-label text-label-md text-on-surface"
  >
    Expiration date{' '}
    <span className="font-body text-on-surface-subtle font-normal">
      (optional)
    </span>
  </label>

  <div className="relative">
    <input
      ref={expiresRef}
      id="create-expiration"
      type="date"
      disabled={saving}
      value={expiresAt}
      min={minDate}
      onChange={(e) => setExpiresAt(e.target.value)}
      aria-invalid={Boolean(errors.expiresAt)}
      className={`lp-date-input w-full rounded-lg border pl-3.5 pr-9 py-2.5 text-body-sm text-on-surface focus:outline-none focus:ring-2 ${
        errors.expiresAt
          ? 'border-error bg-error-subtle/30 focus:border-error focus:ring-error/20'
          : saving
            ? 'border-outline bg-surface-subtle text-on-surface-muted cursor-not-allowed'
            : 'border-outline bg-surface focus:border-accent focus:ring-accent/20'
      }`}
    />

    <button
      type="button"
      disabled={saving}
      aria-label="Open calendar"
      onClick={() => expiresRef.current?.showPicker?.()}
      className={`absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center disabled:cursor-not-allowed ${
        errors.expiresAt
          ? 'text-error'
          : 'text-on-surface-subtle hover:text-on-surface'
      }`}
    >
      <Icon name="calendar_today" className="text-body-md" />
    </button>
  </div>

  {errors.expiresAt && (
    <p className="font-label text-label-sm text-error">
      {errors.expiresAt}
    </p>
  )}
</div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="create-max-clicks" className="font-label text-label-md text-on-surface">
                    Max clicks{' '}
                    <span className="font-body text-on-surface-subtle font-normal">(optional)</span>
                  </label>
                  <input
                    id="create-max-clicks"
                    type="number"
                    disabled={saving}
                    value={maxClicks}
                    onChange={(e) => setMaxClicks(e.target.value)}
                    placeholder="Unlimited"
                    aria-invalid={Boolean(errors.maxClicks)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle tabular-nums focus:outline-none focus:ring-2 ${
                      errors.maxClicks
                        ? 'border-error bg-error-subtle/30 focus:border-error focus:ring-error/20'
                        : saving
                          ? 'border-outline bg-surface-subtle text-on-surface-muted cursor-not-allowed'
                          : 'border-outline bg-surface focus:border-accent focus:ring-accent/20'
                    }`}
                  />
                  {errors.maxClicks && (
                    <p className="font-label text-label-sm text-error">{errors.maxClicks}</p>
                  )}
                </div>
              </div>

              {!errors.expiresAt && !errors.maxClicks && (
                <p className="font-label text-label-sm text-on-surface-subtle -mt-3">
                  Link stops working once the expiration date or max clicks limit is reached.
                </p>
              )}

              <div className="pt-2 border-t border-outline flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeCreateModal}
                  className="rounded-lg border border-outline bg-surface hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 font-label text-label-md text-on-surface transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex items-center gap-2 rounded-lg lp-gradient-btn text-on-primary px-5 py-2.5 font-label text-label-md ${
                    saving ? 'opacity-90 cursor-wait' : ''
                  }`}
                >
                  {saving && <Icon name="progress_activity" className="text-body-md animate-spin" />}
                  <span>{saving ? 'Creating...' : 'Create link'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
