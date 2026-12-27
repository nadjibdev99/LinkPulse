import { Link } from 'react-router-dom';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function NotFoundPage() {
  return (
    <StatusPageLayout>
      <div className="w-[88px] h-[88px] rounded-2xl bg-tint-blue text-ink-blue flex items-center justify-center mb-6">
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
          <circle cx="10.5" cy="10.5" r="7" />
          <path d="M21 21l-5.2-5.2" />
          <path d="M9.1 8.6a1.55 1.55 0 0 1 2.9.6c0 1.05-1.5 1.35-1.5 2.4" />
          <circle cx="10.5" cy="14.1" r="0.5" fill="currentColor" stroke="none" />
        </svg>
      </div>

      <div className="font-headline text-[72px] leading-none font-bold tracking-tight lp-gradient-text mb-3">
        404
      </div>

      <h1 className="font-headline text-[28px] leading-snug font-bold tracking-tight text-on-surface mb-3">
        Link not found
      </h1>

      <p className="font-body text-body-md text-on-surface-muted max-w-[440px]">
        This short link does not exist. Check the address for typing mistakes.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full">
        <Link
          to="/"
          className="lp-gradient-btn text-on-primary rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center"
        >
          Go to LinkPulse
        </Link>
        <Link
          to="/register"
          className="bg-surface border border-outline text-on-surface hover:bg-surface-subtle rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center transition-colors"
        >
          Create a short link
        </Link>
      </div>
    </StatusPageLayout>
  );
}
