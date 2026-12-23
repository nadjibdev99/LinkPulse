import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLinks } from '../context/LinksContext';
import { Icon } from './Icon';

export function DeleteLinkModal() {
  const { deleteTarget, closeDeleteModal, removeLink } = useLinks();
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!deleteTarget) {
      setDeleting(false);
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === 'Escape' && !deleting) closeDeleteModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteTarget, deleting, closeDeleteModal]);

  if (!deleteTarget) return null;

  const handleDelete = () => {
    setDeleting(true);
    setTimeout(() => {
      const id = deleteTarget.id;
      removeLink(id);
      setDeleting(false);
      closeDeleteModal();
      if (location.pathname === `/links/${id}`) {
        navigate('/links');
      }
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-primary/45 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) closeDeleteModal();
      }}
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-outline bg-surface shadow-2xl overflow-hidden">
        <div className="p-6 flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-error-subtle text-error flex items-center justify-center shrink-0">
              <Icon name="delete_forever" className="text-headline-sm" />
            </div>
            <div className="flex flex-col gap-1.5 min-w-0">
              <h2 id="delete-modal-title" className="font-headline text-headline-sm text-on-surface">
                Delete this link?
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Are you sure you want to delete{' '}
                <span className="font-mono text-on-surface">{deleteTarget.shortUrl}</span>? This
                action cannot be undone and all click analytics will be permanently removed.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-outline flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={closeDeleteModal}
              className="rounded-lg border border-outline bg-surface hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 font-label text-label-md text-on-surface transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className={`inline-flex items-center gap-2 rounded-lg bg-error hover:bg-error/90 text-on-error px-5 py-2.5 font-label text-label-md transition-colors ${
                deleting ? 'opacity-90 cursor-wait' : ''
              }`}
            >
              {deleting && <Icon name="progress_activity" className="text-body-md animate-spin" />}
              <span>{deleting ? 'Deleting...' : 'Delete'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
