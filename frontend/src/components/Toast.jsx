import { Icon } from './Icon';

export function Toast({ message, visible }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary rounded-full px-4 py-2.5 shadow-lg flex items-center gap-2 animate-[fadeIn_150ms_ease-out]"
    >
      <Icon name="check_circle" className="text-body-md text-accent-cyan" />
      <span className="font-label text-label-md whitespace-nowrap">
        {message || 'Link copied to clipboard'}
      </span>
    </div>
  );
}
