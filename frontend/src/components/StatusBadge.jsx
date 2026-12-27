export function StatusBadge({ status }) {
  const styles = {
    active: {
      label: 'Active',
      className: 'bg-tint-green text-ink-green',
    },
    limit_reached: {
      label: 'Limit reached',
      className: 'bg-tint-orange text-ink-orange',
    },
    expired: {
      label: 'Expired',
      className: 'bg-error-subtle text-error',
    },
  };
  const cfg = styles[status] || styles.active;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm whitespace-nowrap ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
