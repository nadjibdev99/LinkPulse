import { Icon } from '../Icon';
import { Logo } from '../Logo';

const METRICS = [['Total links', '12'], ['Total clicks', '6,614'], ['Active links', '10'], ['Avg. CTR', '+18.4%']];
const RECENT = [
  ['lp.sh/launch-26', 'acme.dev/blog/introducing-v3-runtime', 'Active', '4,284'],
  ['lp.sh/pricing-q4', 'acme.dev/pricing', 'Active', '1,912'],
  ['lp.sh/beta-invite', 'app.acme.dev/signup', 'Limit reached', '500'],
];
const BENEFITS = [
  ['bolt', 'Fast redirects', 'Short links that redirect instantly.'],
  ['verified_user', 'Secure by default', 'Unsafe URLs and redirect loops are blocked.'],
  ['bar_chart', 'Real-time analytics', 'Clicks, browsers, OS and countries.'],
];
const card = 'rounded-xl border border-outline bg-surface p-4';

export function DashboardPreview() {
  return (
    <section data-reveal id="platform" className="py-16 sm:py-24 px-5 sm:px-6 lp-app-bg">
      <div className="max-w-[1100px] mx-auto flex flex-col gap-10">
        <div className="text-center flex flex-col gap-3">
          <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg">A simple platform for your links</h2>
          <p className="max-w-[560px] mx-auto text-body-md text-on-surface-muted">Manage every short link, monitor live traffic spikes, and export clean QR codes from one uncluttered workspace.</p>
        </div>
        <div className="rounded-2xl border border-accent/20 bg-surface overflow-hidden shadow-[0_24px_60px_-18px_rgba(79,70,229,0.28)]">
          <div className="flex items-center gap-3 border-b border-outline px-4 py-2.5">
            <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="w-2.5 h-2.5 rounded-full bg-outline-strong" />)}</span>
            <span className="mx-auto truncate font-mono text-mono-sm text-on-surface-subtle">app.linkpulse.io/dashboard</span>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-label-sm">Preview</span>
          </div>
          <div className="grid md:grid-cols-[180px_1fr]">
            <div className="hidden md:flex flex-col gap-2 border-r border-outline p-4 lp-sidebar-light-bg">
              <Logo size="sm" />
              <span className="mt-3 text-label-sm text-on-surface-subtle">MENU</span>
              <span className="lp-nav-active text-white rounded-lg px-3 py-2 text-label-md">Dashboard</span>
              <span className="px-3 py-2 text-label-md text-on-surface-muted">My Links</span>
              <div className={`${card} mt-auto`}>
                <span className="block text-label-sm text-on-surface-subtle">YOUR LINKS</span>
                <span className="block text-headline-md">12</span>
                <span className="text-label-sm text-ink-green">10 active</span>
              </div>
            </div>
            <div className="min-w-0 p-4 flex flex-col gap-3 bg-surface-subtle">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {METRICS.map(([label, value]) => (
                  <div key={label} className={`${card} lp-hover`}>
                    <span className="block text-label-sm text-on-surface-muted">{label}</span>
                    <span className="block text-headline-md">{value}</span>
                  </div>
                ))}
              </div>
              <div className="grid lg:grid-cols-2 gap-3">
                <div className={card}>
                  <span className="block text-label-sm text-on-surface-muted">Clicks (Last 7 days)</span>
                  <span className="text-headline-sm">6,614 total</span> <span className="text-label-sm text-ink-green">+18.4%</span>
                  <svg viewBox="0 0 280 90" className="w-full mt-2 text-accent-violet" aria-label="Example clicks chart">
                    <path d="M0 75 L46 60 L92 65 L138 40 L184 46 L230 22 L280 10 V90 H0Z" fill="currentColor" opacity="0.12" />
                    <path d="M0 75 L46 60 L92 65 L138 40 L184 46 L230 22 L280 10" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  </svg>
                  <div className="flex justify-between text-[11px] text-on-surface-subtle">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
                  <div className="mt-3 flex gap-4 text-label-sm"><span>US 42%</span><span>Chrome 64%</span></div>
                </div>
                <div className={card}>
                  <span className="text-title-md">Recent links</span>
                  {RECENT.map(([short, long, status, clicks]) => (
                    <div key={short} className="flex items-center gap-2 border-t border-outline mt-2 pt-2">
                      <span className="min-w-0 mr-auto">
                        <span className="block font-mono text-mono-sm">{short}</span>
                        <span className="block truncate text-[11px] text-on-surface-subtle">{long}</span>
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${status === 'Active' ? 'bg-tint-green text-ink-green' : 'bg-tint-orange text-ink-orange'}`}>{status}</span>
                      <span className="text-label-sm">{clicks}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lp-stagger grid sm:grid-cols-3 gap-4">
          {BENEFITS.map(([icon, title, text]) => (
            <div key={title} className={`${card} lp-hover flex gap-3`}>
              <Icon name={icon} className="text-headline-md text-accent" />
              <span>
                <span className="block text-title-md">{title}</span>
                <span className="text-body-sm text-on-surface-muted">{text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
