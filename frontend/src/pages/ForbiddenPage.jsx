import { Link } from 'react-router-dom';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function ForbiddenPage() {
  return (
    <StatusPageLayout>
      <div className="w-[88px] h-[88px] rounded-2xl bg-error-subtle text-error flex items-center justify-center mb-6">
        <svg
          className="w-10 h-10"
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

      <div className="font-headline text-[72px] leading-none font-bold tracking-tight lp-gradient-text mb-3">
        403
      </div>

      <h1 className="font-headline text-[28px] leading-snug font-bold tracking-tight text-on-surface mb-3">
        Access denied
      </h1>

      <p className="font-body text-body-md text-on-surface-muted max-w-[440px]">
        You do not have permission to view this page. It belongs to another account.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full">
        <Link
          to="/dashboard"
          className="lp-gradient-btn text-on-primary rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center"
        >
          Back to my dashboard
        </Link>
        <Link
          to="/links"
          className="bg-surface border border-outline text-on-surface hover:bg-surface-subtle rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center transition-colors"
        >
          Go to My Links
        </Link>
      </div>
    </StatusPageLayout>
  );
}
