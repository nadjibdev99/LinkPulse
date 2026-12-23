import { Spinner } from './Icon';

export function ColdStartBanner({
  message = 'The server is waking up. This can take up to 30 seconds, please wait...',
  rounded = 'rounded-xl',
}) {
  return (
    <div
      role="status"
      className={`${rounded} border border-accent/25 bg-tint-blue px-4 py-3 flex items-center gap-3`}
    >
      <Spinner className="w-4 h-4 text-ink-blue" />
      <span className="font-body text-body-sm text-ink-blue">{message}</span>
    </div>
  );
}
