import { Icon } from './Icon';

export function StatCard({
  label,
  value,
  sublabel,
  sublabelClass = 'text-on-surface-subtle',
  valueClass = 'text-on-surface',
  borderColor = 'border-l-accent',
  icon,
  iconBg = 'bg-tint-blue text-ink-blue',
}) {
  return (
    <div
      className={`bg-surface rounded-lg border border-outline border-l-4 ${borderColor} p-5 lp-card-shadow flex items-start justify-between gap-3`}
    >
      <div className="flex flex-col gap-1 min-w-0">
        <span className="font-label text-label-md text-on-surface-muted">{label}</span>
        <span className={`font-headline text-headline-md tabular-nums ${valueClass}`}>
          {value}
        </span>
        <span className={`font-label text-label-sm ${sublabelClass}`}>{sublabel}</span>
      </div>
      <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon name={icon} className="text-body-lg" />
      </div>
    </div>
  );
}
