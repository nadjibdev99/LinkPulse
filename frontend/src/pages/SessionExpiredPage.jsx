import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function SessionExpiredPage() {
  return (
    <StatusPageLayout>
      <div className="w-[88px] h-[88px] rounded-2xl bg-tint-violet text-ink-violet flex items-center justify-center mb-6">
        <Icon name="lock_clock" className="text-[42px]" />
      </div>

      <h1 className="font-headline text-[28px] leading-snug font-bold tracking-tight text-on-surface mb-3">
        Your session has expired
      </h1>

      <p className="font-body text-body-md text-on-surface-muted max-w-[440px]">
        For your security, you were logged out. Please log in again to continue.
      </p>

      <div className="mt-8 flex flex-col items-center gap-4 w-full">
        <Link
          to="/login"
          className="w-full lp-gradient-btn text-on-primary rounded-full px-6 py-3 font-label text-label-md inline-flex items-center justify-center"
        >
          Log in
        </Link>
        <Link
          to="/"
          className="font-label text-label-sm text-on-surface-subtle hover:text-on-surface transition-colors"
        >
          Back to home
        </Link>
      </div>
    </StatusPageLayout>
  );
}
