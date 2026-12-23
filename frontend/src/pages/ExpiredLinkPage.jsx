import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function ExpiredLinkPage({ shortUrl = 'lp.sh/winter-sale', expiredDate = 'Dec 1, 2026' }) {
  // Temporary: /410?reason=limit. Later this comes from the backend.
  const [params] = useSearchParams();
  const reason = params.get('reason') === 'limit' ? 'limit' : 'date';

  return (
    <StatusPageLayout>
      <div className="w-[88px] h-[88px] rounded-2xl bg-tint-orange text-ink-orange flex items-center justify-center mb-6">
        <Icon name="schedule" className="text-[42px]" />
      </div>

      <div className="font-headline text-[72px] leading-none font-bold tracking-tight lp-gradient-text mb-3">
        410
      </div>

      <h1 className="font-headline text-[28px] leading-snug font-bold tracking-tight text-on-surface mb-3">
        This link has expired
      </h1>

      <p className="font-body text-body-md text-on-surface-muted max-w-[440px]">
        {reason === 'limit'
          ? 'The owner of this short link set a click limit, and this link reached its maximum number of clicks. It cannot be used anymore.'
          : `The owner of this short link set an expiration date, and this link expired on ${expiredDate}. It cannot be used anymore.`}
      </p>

      <div className="mt-5 inline-flex items-center rounded-full bg-surface-muted border border-outline px-3.5 py-1.5 font-mono text-label-md text-on-surface-muted">
        {shortUrl}
      </div>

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
          Create your own short link
        </Link>
      </div>
    </StatusPageLayout>
  );
}
