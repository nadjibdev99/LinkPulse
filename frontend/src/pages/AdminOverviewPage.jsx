import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../components/AdminLayout';
import { ClicksChart } from '../components/ClicksChart';
import { Icon } from '../components/Icon';
import { StatCard } from '../components/StatCard';
import { getAdminOverview } from '../data/mockAdmin';

function StatusBadge({ status }) {
  const styles = {
    active: 'bg-success-subtle text-ink-green',
    limit_reached: 'bg-tint-orange text-ink-orange',
    expired: 'bg-error-subtle text-error',
  };
  const labels = { active: 'Active', limit_reached: 'Limit reached', expired: 'Expired' };
  return <span className={`rounded-full px-2 py-1 font-label text-[11px] ${styles[status]}`}>{labels[status]}</span>;
}

export function AdminOverviewPage() {
  const [searchParams] = useSearchParams();
  const [period, setPeriod] = useState('7d');
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);

  const load = async () => {
    setStatus('loading');
    try {
      const next = await getAdminOverview(searchParams.get('state'));
      setData(next);
      setStatus(next ? 'ready' : 'empty');
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const next = await getAdminOverview(searchParams.get('state'));
        if (!ignore) {
          setData(next);
          setStatus(next ? 'ready' : 'empty');
        }
      } catch {
        if (!ignore) setStatus('error');
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [searchParams]);

  return (
    <AdminLayout>
      {status === 'loading' && (
        <div role="status" className="rounded-xl border border-accent/20 bg-accent-subtle px-4 py-3 flex items-center gap-2 text-[13px] text-ink-blue">
          <span className="material-symbols-outlined lp-spinner text-body-md">refresh</span>
          The server is waking up. This can take up to 30 seconds, please wait...
        </div>
      )}

      <section className="relative overflow-hidden lp-panel-gradient rounded-xl px-6 sm:px-8 pt-7 sm:pt-8 pb-16 flex items-center justify-between gap-4">
        <div aria-hidden="true" className="absolute inset-0 lp-panel-grid pointer-events-none" />
        <div aria-hidden="true" className="absolute -top-16 -right-12 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-1">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-white/90"><Icon name="shield" className="text-[13px]" />Admin</div>
          <h1 className="font-headline text-headline-md text-on-primary mt-1">Platform overview</h1>
          <p className="font-body text-body-sm text-on-primary/90">Monitor all users and links in one place.</p>
        </div>
        <Link to="/admin/links" className="relative z-10 shrink-0 inline-flex items-center gap-2 rounded-lg bg-surface hover:bg-surface-subtle text-on-surface px-4 py-2.5 font-label text-label-lg border border-surface shadow-sm">View all links <Icon name="arrow_forward" className="text-body-md" /></Link>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 -mt-12 px-2 sm:px-4 relative z-10">
        {status === 'loading' ? [0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[118px] rounded-lg border border-outline bg-surface p-5 lp-card-shadow"><div className="h-3 w-20 rounded bg-surface-muted lp-skeleton mb-3" /><div className="h-7 w-16 rounded bg-surface-muted lp-skeleton mb-3" /><div className="h-3 w-24 rounded bg-surface-muted lp-skeleton" /></div>
        )) : status === 'error' ? [0, 1, 2, 3].map((i) => (
          <StatCard key={i} label={['Total users', 'Total links', 'Total clicks', 'Disabled links'][i]} value="--" sublabel="Unavailable" valueClass="text-on-surface-subtle" borderColor={['border-l-accent', 'border-l-accent-violet', 'border-l-accent-cyan', 'border-l-slate-500'][i]} icon={['group', 'link', 'ads_click', 'block'][i]} />
        )) : (
          <>
            <StatCard label="Total users" value={data.users.toLocaleString()} sublabel={data.usersDelta} sublabelClass="text-ink-green" borderColor="border-l-accent" icon="group" iconBg="bg-tint-blue text-ink-blue" />
            <StatCard label="Total links" value={data.links.toLocaleString()} sublabel={data.linksCaption} borderColor="border-l-accent-violet" icon="link" iconBg="bg-tint-violet text-ink-violet" />
            <StatCard label="Total clicks" value={data.clicks.toLocaleString()} sublabel={data.clicksDelta} sublabelClass="text-ink-green" borderColor="border-l-accent-cyan" icon="ads_click" iconBg="bg-tint-cyan text-ink-cyan" />
            <StatCard label="Disabled links" value={data.disabledLinks.toLocaleString()} sublabel={data.disabledCaption} borderColor="border-l-slate-500" icon="block" iconBg="bg-surface-muted text-on-surface-muted" />
          </>
        )}
      </section>

      {status === 'error' ? (
        <section role="alert" className="min-h-[380px] rounded-xl border border-error/25 bg-error-subtle flex flex-col items-center justify-center text-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center"><Icon name="warning" className="text-headline-md" /></div>
          <div><h2 className="font-headline text-headline-sm text-on-error-subtle">Something went wrong</h2><p className="font-body text-body-sm text-on-surface-muted">We could not load the platform data.</p></div>
          <button type="button" onClick={load} className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2.5 font-label text-label-md inline-flex items-center gap-2"><Icon name="refresh" className="text-body-md" />Retry</button>
        </section>
      ) : status === 'empty' ? (
        <>
          <ClicksChart seriesMap={{ '7d': { yMax: 1, activeIndex: 0, tooltipDate: '', labels: [], values: [] }, '30d': { yMax: 1, activeIndex: 0, tooltipDate: '', labels: [], values: [] }, '90d': { yMax: 1, activeIndex: 0, tooltipDate: '', labels: [], values: [] } }} period={period} onPeriodChange={setPeriod} subtitle="Clicks on all links" empty showUtcNote
            emptyAction={<div className="h-[230px] rounded-lg border border-outline bg-surface-subtle flex flex-col items-center justify-center gap-2"><Icon name="bar_chart" className="text-headline-md text-on-surface-subtle" /><span className="font-headline text-headline-sm">No clicks yet</span></div>} />
          <section className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] gap-6">
            <div className="h-[260px] rounded-xl border border-outline bg-surface flex flex-col items-center justify-center gap-2"><Icon name="link" className="text-body-lg text-accent" /><span className="font-headline text-headline-sm">No links yet</span></div>
            <div className="h-[260px] rounded-xl border border-outline bg-surface flex flex-col items-center justify-center gap-2"><Icon name="bar_chart" className="text-body-lg text-on-surface-subtle" /><span className="font-headline text-headline-sm">No links yet</span></div>
          </section>
        </>
      ) : status === 'ready' && (
        <>
          <ClicksChart seriesMap={data.chart} period={period} onPeriodChange={setPeriod} subtitle="Clicks on all links of all users" showUtcNote />
          <section className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] gap-6">
            <div className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-hidden">
              <div className="h-[58px] px-5 flex items-center justify-between border-b border-outline"><h2 className="font-headline text-headline-sm">Latest links</h2><Link to="/admin/links" className="text-accent font-label text-label-md">View all</Link></div>
              <div className="divide-y divide-outline">
                {data.latestLinks.map((link) => (
                  <div key={link.id} className="grid grid-cols-[36px_minmax(0,1fr)_auto] sm:grid-cols-[36px_minmax(0,1.4fr)_minmax(150px,1fr)_auto_auto] items-center gap-3 px-4 py-3">
                    <span className="w-8 h-8 rounded-full bg-surface-muted text-on-surface-muted flex items-center justify-center"><Icon name="link" className="text-[14px]" /></span>
                    <div className="min-w-0"><span className="font-mono text-mono-sm text-on-surface block truncate">{link.shortUrl}</span><span className="text-[11px] text-on-surface-subtle block truncate">{link.destination}</span></div>
                    <div className="hidden sm:flex items-center gap-2 min-w-0"><span className="w-6 h-6 rounded-full bg-tint-blue text-ink-blue flex items-center justify-center text-[11px] shrink-0">{link.ownerInitial}</span><span className="text-[12px] text-on-surface-muted truncate">{link.ownerEmail}</span></div>
                    <div className="hidden sm:block"><StatusBadge status={link.status} /></div>
                    <span className="text-[11px] text-on-surface-subtle whitespace-nowrap">{link.createdAgo}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-hidden">
              <div className="px-5 py-4 border-b border-outline"><h2 className="font-headline text-headline-sm">Top links</h2><p className="font-body text-body-sm text-on-surface-muted">By clicks, all users</p></div>
              <div className="p-5 flex flex-col gap-4">
                {data.topLinks.map((link, index) => {
                  const width = `${Math.round((link.clicks / data.topLinks[0].clicks) * 100)}%`;
                  return <div key={link.shortUrl} className="flex flex-col gap-1.5"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2.5 min-w-0"><span className="w-6 h-6 rounded-md bg-surface-muted text-on-surface-muted flex items-center justify-center text-[11px]">{index + 1}</span><span className="font-mono text-mono-sm text-on-surface truncate">{link.shortUrl}</span></div><span className="font-mono text-mono-sm tabular-nums">{link.clicks.toLocaleString()}</span></div><div className="h-2 rounded-full bg-surface-muted overflow-hidden ml-0"><div className="h-full rounded-full lp-gradient-bg" style={{ width }} /></div></div>;
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  );
}
