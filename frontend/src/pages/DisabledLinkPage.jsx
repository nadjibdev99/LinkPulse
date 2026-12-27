import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { StatusPageLayout } from '../components/StatusPageLayout';

export function DisabledLinkPage() {
  const [params] = useSearchParams();
  const shortUrl = params.get('slug') || 'lp.sh/win-tphone';

  return (
    <StatusPageLayout compact>
      <div className="w-12 h-12 rounded-xl bg-surface-muted text-on-surface flex items-center justify-center mb-4">
        <Icon name="block" className="text-[26px]" />
      </div>

      <h1 className="font-headline text-[20px] leading-7 font-bold tracking-tight text-on-surface mb-2">
        This link is unavailable
      </h1>

      <p className="font-body text-[12px] leading-5 text-on-surface-muted max-w-[310px]">
        This short link was disabled by an administrator. If you think this is a mistake, contact the person who shared it.
      </p>

      <div className="mt-5 inline-flex items-center rounded-full bg-surface-muted border border-outline px-3 py-1.5 font-mono text-[11px] text-on-surface-muted">
        {shortUrl}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 w-full">
        <Link
          to="/"
          className="lp-gradient-btn text-on-primary rounded-full px-5 py-2.5 font-label text-[12px] inline-flex items-center justify-center"
        >
          Go to LinkPulse
        </Link>
        <Link
          to="/register"
          className="bg-surface border border-outline text-on-surface hover:bg-surface-subtle rounded-full px-4 py-2.5 font-label text-[12px] inline-flex items-center justify-center transition-colors"
        >
          Create your own short link
        </Link>
      </div>
    </StatusPageLayout>
  );
}
