import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export function AdminActionModal({ open, mode, link, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [ownerNote, setOwnerNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    window.dispatchEvent(new Event('lp-close-admin-navigation'));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const isDisable = mode === 'disable';
  const isDelete = mode === 'delete';
  const title = isDisable ? 'Disable this link?' : isDelete ? 'Delete this link permanently?' : 'Enable this link?';
  const submitLabel = isDisable ? 'Disable link' : isDelete ? 'Delete' : 'Enable link';

  const submit = async () => {
    if (isDisable) {
      const trimmed = reason.trim();
      if (trimmed.length < 5) {
        setError('Enter a reason with at least 5 characters');
        return;
      }
    }
    setLoading(true);
    await onConfirm({ reason: reason.trim() });
    setLoading(false);
    setReason('');
    setOwnerNote('');
    setError('');
  };

  const close = () => {
    setReason('');
    setOwnerNote('');
    setError('');
    setLoading(false);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-primary/45 backdrop-blur-[2px]" onClick={close} />
      <div role="dialog" aria-modal="true" aria-labelledby="admin-action-title" className={`relative z-10 rounded-xl bg-surface border border-outline lp-auth-card-shadow ${
        isDisable ? 'w-full max-w-[340px] px-6 pt-6 pb-5' :
        isDelete ? 'w-full max-w-[330px] px-6 pt-5 pb-5' :
        'w-full max-w-[310px] px-6 pt-5 pb-5'
      }`}>
        <button type="button" onClick={close} aria-label="Close" className="absolute top-4 right-4 w-8 h-8 rounded-lg text-on-surface-muted hover:bg-surface-muted flex items-center justify-center"><Icon name="close" className="text-body-md" /></button>
        <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-3 ${isDisable || isDelete ? 'bg-error-subtle text-error' : 'bg-success-subtle text-success'}`}>
          <Icon name={isDisable ? 'block' : isDelete ? 'delete' : 'check'} className="text-[18px]" />
        </div>
        <h2 id="admin-action-title" className="font-headline text-[16px] leading-6 text-on-surface">{title}</h2>
        <p className="mt-2 font-body text-[12px] leading-5 text-on-surface-muted">
          {isDisable ? (
            <>lp.sh/{link?.id} will stop redirecting immediately.<br />Visitors will see an unavailable page.</>
          ) : isDelete ? (
            <>lp.sh/{link?.id} and all its statistics will be removed.<br />This cannot be undone.</>
          ) : (
            <>lp.sh/{link?.id} will start redirecting again.</>
          )}
        </p>
        {isDisable && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
            <label htmlFor="disable-reason" className="font-label text-[11px] text-on-surface">Reason <span className="text-error">*</span></label>
            <select id="disable-reason" value={reason} onChange={(event) => { setReason(event.target.value); setError(''); }} className={`h-9 rounded-lg border px-3 text-[12px] bg-surface text-on-surface ${error ? 'border-error' : 'border-outline'}`}>
              <option value="">Select a reason</option>
              <option value="Spam or abusive link">Spam or abusive link</option>
              <option value="Malware or phishing">Malware or phishing</option>
              <option value="Policy violation">Policy violation</option>
              <option value="Other administrative reason">Other administrative reason</option>
            </select>
            {error && <span role="alert" className="font-label text-label-sm text-error">{error}</span>}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="owner-note" className="font-label text-[11px] text-on-surface">Note for the owner</label>
              <textarea id="owner-note" value={ownerNote} onChange={(event) => setOwnerNote(event.target.value)} placeholder="Add a short explanation..." className="h-[82px] resize-none rounded-lg border border-outline px-3 py-2 text-[12px] text-on-surface placeholder:text-on-surface-subtle focus:border-accent focus:outline-none" />
            </div>
          </div>
        )}
        {isDelete && <p className="mt-2 font-body text-[11px] text-on-surface-muted">Owner: {link?.ownerEmail}</p>}
        <div className={`${isDisable ? 'mt-5' : 'mt-4'} flex justify-end gap-2`}>
          <button type="button" onClick={close} className="h-9 rounded-lg border border-outline px-4 font-label text-[12px] text-on-surface-muted hover:bg-surface-muted">Cancel</button>
          <button type="button" disabled={loading} onClick={submit} className={`h-9 rounded-lg px-4 font-label text-[12px] text-white disabled:opacity-70 ${isDisable || isDelete ? 'bg-error hover:bg-error/90' : 'bg-success hover:bg-success/90'}`}>
            {loading ? (isDisable ? 'Disabling...' : isDelete ? 'Deleting...' : 'Enabling...') : submitLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
