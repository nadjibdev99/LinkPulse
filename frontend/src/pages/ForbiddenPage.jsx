import { Link } from 'react-router-dom';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function ForbiddenPage() {
  return (
    <StatusPageLayout compact>
      <div className="w-12 h-12 rounded-xl bg-error-subtle text-error flex items-center justify-center mb-3">
        <svg
          className="w-6 h-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2.5L4.5 5.8v5.5c0 4.9 3.2 9.3 7.5 10.7 4.3-1.4 7.5-5.8 7.5-10.7V5.8L12 2.5z" />
          <rect x="9" y="11" width="6" height="4.5" rx="1" />
          <path d="M10.2 11V9.5a1.8 1.8 0 0 1 3.6 0V11" />
        </svg>
      </div>

      <div className="font-headline text-[54px] leading-[60px] font-bold tracking-tight lp-gradient-text mb-1">
        403
      </div>

      <h1 className="font-headline text-[20px] leading-7 font-bold tracking-tight text-on-surface mb-2">
        Admins only
      </h1>

      <p className="font-body text-[12px] leading-5 text-on-surface-muted max-w-[300px]">
        This area is reserved for administrators. Your account does not have access.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 w-full">
        <Link
          to="/dashboard"
          className="lp-gradient-btn text-on-primary rounded-full px-5 py-2.5 font-label text-[12px] inline-flex items-center justify-center"
        >
          Back to my dashboard
        </Link>
        <Link
          to="/links"
          className="bg-surface border border-outline text-on-surface hover:bg-surface-subtle rounded-full px-4 py-2.5 font-label text-[12px] inline-flex items-center justify-center transition-colors"
        >
          Go to My Links
        </Link>
      </div>
    </StatusPageLayout>
  );
}
