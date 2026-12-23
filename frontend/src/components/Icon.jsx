export function Icon({ name, className = '', ariaHidden = true }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden={ariaHidden}
    >
      {name}
    </span>
  );
}

export function Spinner({ className = 'w-4 h-4 text-ink-blue' }) {
  return (
    <svg
      className={`${className} lp-spinner shrink-0`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
