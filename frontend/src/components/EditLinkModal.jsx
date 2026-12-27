import { useEffect, useRef, useState } from "react";
import { useLinks } from "../context/LinksContext";
import { Icon } from "./Icon";
function toDateInputValue(value) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "";

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function EditLinkModal() {
  const { editTarget, closeEditModal, updateLink } = useLinks();
  const [destination, setDestination] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxClicks, setMaxClicks] = useState("");
  const [saving, setSaving] = useState(false);
  const expiresRef = useRef(null);
  useEffect(() => {
    if (editTarget) {
      setDestination(editTarget.destination || "");
      setExpiresAt(toDateInputValue(editTarget.expiresAt));
      setMaxClicks(editTarget.maxClicks ? String(editTarget.maxClicks) : "");
      setSaving(false);
    }
  }, [editTarget]);

  useEffect(() => {
    if (!editTarget) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) closeEditModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editTarget, saving, closeEditModal]);

  if (!editTarget) return null;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const minDate = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    String(tomorrow.getDate()).padStart(2, "0"),
  ].join("-");
  const handleSubmit = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      updateLink(editTarget.id, { destination, expiresAt, maxClicks });
      setSaving(false);
      closeEditModal();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-primary/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) closeEditModal();
      }}
    >
      <div className="w-full max-w-[540px] rounded-2xl border border-outline bg-surface shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-tint-violet text-ink-violet flex items-center justify-center shrink-0">
              <Icon name="edit" className="text-body-lg" />
            </div>
            <h2
              id="edit-modal-title"
              className="font-headline text-headline-sm text-on-surface"
            >
              Edit link
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={closeEditModal}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg hover:bg-surface-muted text-on-surface-muted hover:text-on-surface disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
          {/* Read-only Short Link */}
          <div
            className={`flex flex-col gap-1.5 ${saving ? "opacity-70" : ""}`}
          >
            <span className="font-label text-label-md text-on-surface">
              Short link
            </span>
            <div className="rounded-lg border border-outline bg-surface-subtle px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-mono text-mono-md text-on-surface-muted">
                {editTarget.shortUrl}
              </span>
              <Icon
                name="lock"
                className="text-body-md text-on-surface-subtle"
              />
            </div>
            <p className="font-label text-label-sm text-on-surface-subtle">
              Short link cannot be changed after creation.
            </p>
          </div>

          {/* Destination URL */}
          <div
            className={`flex flex-col gap-1.5 ${saving ? "opacity-70" : ""}`}
          >
            <label
              htmlFor="edit-dest-url"
              className="font-label text-label-md text-on-surface"
            >
              Destination URL <span className="text-error">*</span>
            </label>
            <input
              id="edit-dest-url"
              type="url"
              required
              disabled={saving}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full rounded-lg border border-outline bg-surface px-3.5 py-2.5 text-body-sm text-on-surface disabled:bg-surface-subtle disabled:text-on-surface-muted disabled:cursor-not-allowed focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          {/* Expiration & Max Clicks Row */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${saving ? "opacity-70" : ""}`}
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-expiration-date"
                className="font-label text-label-md text-on-surface"
              >
                Expiration date{" "}
                <span className="font-body text-on-surface-subtle font-normal">
                  (optional)
                </span>
              </label>
              <div className="relative">
                <input
                  ref={expiresRef}
                  id="edit-expiration-date"
                  type="date"
                  disabled={saving}
                  value={expiresAt}
                  min={minDate}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="lp-date-input w-full rounded-lg border border-outline bg-surface pl-3.5 pr-9 py-2.5 text-body-sm text-on-surface disabled:bg-surface-subtle disabled:text-on-surface-muted disabled:cursor-not-allowed focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />

                <button
                  type="button"
                  disabled={saving}
                  aria-label="Open calendar"
                  onClick={() => expiresRef.current?.showPicker?.()}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center text-on-surface-subtle hover:text-on-surface disabled:cursor-not-allowed"
                >
                  <Icon name="calendar_today" className="text-body-md" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-max-clicks"
                className="font-label text-label-md text-on-surface"
              >
                Max clicks{" "}
                <span className="font-body text-on-surface-subtle font-normal">
                  (optional)
                </span>
              </label>
              <input
                id="edit-max-clicks"
                type="number"
                min="1"
                disabled={saving}
                value={maxClicks}
                onChange={(e) => setMaxClicks(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-lg border border-outline bg-surface px-3.5 py-2.5 text-body-sm text-on-surface tabular-nums placeholder:text-on-surface-subtle disabled:bg-surface-subtle disabled:text-on-surface-muted disabled:cursor-not-allowed focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
              <p className="font-label text-label-sm text-on-surface-subtle tabular-nums">
                Current clicks: {editTarget.clicks.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-outline flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={closeEditModal}
              className="rounded-lg border border-outline bg-surface hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 font-label text-label-md text-on-surface transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-2 rounded-lg lp-gradient-btn text-on-primary px-5 py-2.5 font-label text-label-md ${
                saving ? "opacity-90 cursor-wait" : ""
              }`}
            >
              {saving && (
                <Icon
                  name="progress_activity"
                  className="text-body-md animate-spin"
                />
              )}
              <span>{saving ? "Saving..." : "Save changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
