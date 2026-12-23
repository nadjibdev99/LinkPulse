import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function ErrorPage() {
  return (
    <StatusPageLayout>
      <div className="w-[88px] h-[88px] rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mb-6">
        <Icon name="warning" className="text-[42px]" />
      </div>

      <h1 className="font-headline text-[28px] leading-snug font-bold tracking-tight text-on-surface mb-3">
        Something went wrong
      </h1>

      <p className="font-body text-body-md text-on-surface-muted max-w-[440px]">
        An unexpected error occurred. This can happen when the server is waking up. Please try again
        in a few seconds.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="lp-gradient-btn text-on-primary rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center gap-2"
        >
          <Icon name="refresh" className="text-body-md" />
          <span>Try again</span>
        </button>
        <Link
          to="/"
          className="bg-surface border border-outline text-on-surface hover:bg-surface-subtle rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center transition-colors"
        >
          Go to home
        </Link>
      </div>

      <p className="mt-5 font-label text-label-sm text-on-surface-subtle">
        If the problem continues, come back later.
      </p>
    </StatusPageLayout>
  );
}
