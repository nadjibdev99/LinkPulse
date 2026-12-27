import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { QrCodeSvg } from '../components/QrCodeSvg';

const NAV_LINKS = [
  { href: '#platform', label: 'Platform' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Contact' },
];

const FEATURES = [
  {
    icon: 'link',
    title: 'Instant URL shortening',
    description:
      'Turn long, messy addresses into clean lp.sh short links built for social posts, emails, and campaigns.',
    tint: 'bg-tint-blue text-ink-blue',
  },
  {
    icon: 'edit',
    title: 'Custom aliases',
    description:
      'Choose memorable slugs like lp.sh/launch-26 so your audience recognizes and trusts every link before clicking.',
    tint: 'bg-tint-violet text-ink-violet',
  },
  {
    icon: 'schedule',
    title: 'Expiration & click limits',
    description:
      'Set an expiration date or maximum click count. Visitors automatically see a clean 410 page once reached.',
    tint: 'bg-tint-orange text-ink-orange',
  },
  {
    icon: 'qr_code_2',
    title: 'QR code generation',
    description:
      'Generate crisp, scan-ready QR codes for every short link and download them as high-resolution PNG files.',
    tint: 'bg-tint-cyan text-ink-cyan',
  },
  {
    icon: 'bar_chart',
    title: 'Click analytics',
    description:
      'Monitor clicks over time with 7, 30, and 90-day views plus browser, operating system, and country breakdowns.',
    tint: 'bg-tint-green text-ink-green',
  },
  {
    icon: 'verified_user',
    title: 'Link safety checks',
    description:
      'Validate URLs before publishing and monitor active, limit-reached, and expired destinations from one place.',
    tint: 'bg-tint-pink text-ink-pink',
  },
];

const STEPS = [
  {
    number: '01',
    icon: 'add_link',
    title: 'Paste your long URL',
    description:
      'Enter any destination URL, optionally add a custom slug, expiration date, or click limit.',
  },
  {
    number: '02',
    icon: 'qr_code_2',
    title: 'Share link or QR code',
    description:
      'Copy your short lp.sh link in one click or download its QR code for flyers, slides, and posts.',
  },
  {
    number: '03',
    icon: 'insights',
    title: 'Track every click',
    description:
      'Open your dashboard to review live trends, top countries, browsers, devices, and recent visits.',
  },
];

const STATS = [
  { value: '120K+', label: 'Short links created', detail: 'Across teams and creators' },
  { value: '2.4M+', label: 'Clicks tracked', detail: 'With real-time insights' },
  { value: '99.9%', label: 'Redirect uptime', detail: 'Fast global resolution' },
  { value: '<50ms', label: 'Average redirect', detail: 'Low-latency link routing' },
];

const FAQS = [
  {
    q: 'Is LinkPulse free to get started?',
    a: 'Yes. You can create an account in seconds, shorten URLs, customize aliases, generate QR codes, and view click analytics right from your dashboard.',
  },
  {
    q: 'Can I customize my short link alias?',
    a: 'Yes. When creating a link, enter any available slug made of letters, numbers, hyphens, or underscores. Leave it blank to generate a random short link automatically.',
  },
  {
    q: 'What happens when a link expires or hits its click limit?',
    a: 'Visitors are shown a clean 410 page explaining that the link is no longer active. You can edit the link anytime from your dashboard to extend the date or raise the click limit.',
  },
  {
    q: 'Can I download QR codes for my links?',
    a: 'Every short link includes a QR code preview. Open the QR modal from My Links or Link Statistics to download a crisp PNG ready for print or digital use.',
  },
  {
    q: 'What analytics do you track for each click?',
    a: 'LinkPulse tracks total clicks, clicks over time (7, 30, and 90 days), browser, operating system, country from IP address, and a list of the most recent visits.',
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoUrl, setDemoUrl] = useState('');
  const [demoResult, setDemoResult] = useState('lp.sh/launch-26');
  const [demoError, setDemoError] = useState('');
  const [demoCopied, setDemoCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  const handleDemoShorten = (e) => {
    e.preventDefault();
    const trimmed = demoUrl.trim();
    if (!trimmed || !/^https?:\/\/.+\..+/i.test(trimmed)) {
      setDemoError('Please enter a valid URL starting with https:// or http://.');
      return;
    }
    setDemoError('');
    const slug = trimmed
      .replace(/^https?:\/\/(www\.)?/i, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 12)
      .toLowerCase();
    setDemoResult(`lp.sh/${slug || 'short-link'}`);
    setDemoCopied(false);
  };

  const handleDemoCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`https://${demoResult}`).catch(() => {});
    }
    setDemoCopied(true);
    setTimeout(() => setDemoCopied(false), 2000);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      return;
    }
    setContactSent(true);
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body overflow-x-hidden">
      {/* Header Navigation */}
      <header className="sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-outline/80">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Logo size="md" to="/" />

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className="font-label text-label-md text-on-surface-muted hover:text-on-surface px-3 py-2 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="lp-gradient-btn text-on-primary rounded-full px-5 py-2 font-label text-label-md inline-flex items-center justify-center"
            >
              Get started
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden w-9 h-9 rounded-lg border border-outline bg-surface flex items-center justify-center text-on-surface"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-body-lg" />
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-outline bg-surface px-5 py-4 flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-lg text-on-surface-muted hover:text-on-surface py-1.5"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 border-t border-outline flex items-center gap-3">
              <Link
                to="/login"
                className="flex-1 text-center rounded-full border border-outline py-2 font-label text-label-md text-on-surface"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center rounded-full lp-gradient-btn text-on-primary py-2 font-label text-label-md"
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden lp-lavender-bg border-b border-outline/60">
        <div aria-hidden="true" className="absolute inset-0 hero-dot-grid opacity-70 pointer-events-none" />
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute top-12 -right-24 w-96 h-96 rounded-full bg-accent-violet/10 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 w-96 h-96 rounded-full bg-accent-cyan/10 blur-3xl" />
        </div>

        <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/90 px-3.5 py-1.5 font-label text-label-sm text-ink-blue shadow-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-accent-cyan" />
            <span>Short links, clear insights</span>
          </span>

          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-surface max-w-[820px] tracking-tight">
            Shorten links.{' '}
            <span className="lp-gradient-text-cyan">Understand every click.</span>
          </h1>

          <p className="mt-5 font-body text-body-md sm:text-body-lg text-on-surface-muted max-w-[600px]">
            Create custom short links with expiration dates, click limits, QR codes, and clean
            real-time analytics — all from one simple dashboard.
          </p>

          {/* Interactive Shortener Demo Card */}
          <form
            onSubmit={handleDemoShorten}
            noValidate
            className="mt-9 w-full max-w-[660px] bg-surface border border-outline rounded-2xl p-2.5 lp-auth-card-shadow flex flex-col sm:flex-row items-stretch gap-2.5"
          >
            <div className="relative flex-1 flex items-center">
              <Icon
                name="link"
                className="text-body-lg text-on-surface-subtle absolute left-3.5 pointer-events-none"
              />
              <input
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="Paste a long URL (https://example.com/...)"
                aria-label="Long URL to shorten"
                className="w-full rounded-xl border border-transparent bg-surface-subtle pl-10 pr-4 py-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <button
              type="submit"
              className="lp-gradient-btn text-on-primary rounded-xl px-6 py-3 font-label text-label-lg shrink-0 inline-flex items-center justify-center gap-2"
            >
              <span>Shorten link</span>
              <Icon name="arrow_forward" className="text-body-md" />
            </button>
          </form>

          {demoError && (
            <p className="mt-2.5 font-label text-label-sm text-error">{demoError}</p>
          )}

          {/* Demo Result Pill */}
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-outline bg-surface px-4 py-2 lp-card-shadow">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-ink-green">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Ready
            </span>
            <span className="h-4 w-px bg-outline" />
            <span className="font-mono text-mono-md text-on-surface">{demoResult}</span>
            <button
              type="button"
              onClick={handleDemoCopy}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm transition-colors ${
                demoCopied
                  ? 'bg-tint-blue text-ink-blue'
                  : 'bg-surface-muted hover:bg-tint-blue text-on-surface-muted hover:text-ink-blue'
              }`}
            >
              <Icon name={demoCopied ? 'check' : 'content_copy'} className="text-body-sm" />
              <span>{demoCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="lp-gradient-btn text-on-primary rounded-full px-7 py-3 font-label text-label-lg inline-flex items-center gap-2"
            >
              <span>Create free account</span>
              <Icon name="arrow_forward" className="text-body-md" />
            </Link>
            <Link
              to="/dashboard"
              className="rounded-full border border-outline bg-surface hover:bg-surface-subtle text-on-surface px-7 py-3 font-label text-label-lg inline-flex items-center gap-2 transition-colors"
            >
              <Icon name="home" className="text-body-md text-on-surface-muted" />
              <span>Open dashboard</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. PLATFORM PREVIEW SECTION */}
      <section id="platform" className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-10">
          <div className="text-center max-w-[640px] mx-auto flex flex-col gap-3">
            <span className="font-label text-label-sm uppercase tracking-widest text-accent font-semibold">
              Platform
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              One clean workspace for every link
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Manage active campaigns, track real-time performance, and control expiration rules
              without clutter.
            </p>
          </div>

          {/* Dashboard Preview Frame */}
          <div className="rounded-3xl border border-outline bg-[#F6F7FB] p-4 sm:p-6 lp-auth-card-shadow">
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5">
              {/* Mini Sidebar Preview */}
              <div className="hidden lg:flex flex-col justify-between rounded-2xl border border-outline lp-sidebar-light-bg p-4 gap-5">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg lp-gradient-bg text-white flex items-center justify-center">
                      <Icon name="link" className="text-body-md" />
                    </span>
                    <span className="font-headline text-title-md font-bold text-on-surface">
                      LinkPulse
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="lp-nav-active text-white h-10 rounded-xl px-3 flex items-center gap-2.5 font-label text-label-md">
                      <Icon name="home" className="text-body-md" />
                      <span>Dashboard</span>
                    </div>
                    <div className="text-on-surface-muted h-10 rounded-xl px-3 flex items-center gap-2.5 font-label text-label-md">
                      <Icon name="link" className="text-body-md" />
                      <span>My Links</span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl lp-tip-card-light p-3 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <Icon name="lightbulb" className="text-body-sm text-amber-600" />
                    <span className="text-[12px] font-semibold text-on-surface">Tip</span>
                  </div>
                  <p className="text-[11px] text-on-surface-muted leading-relaxed">
                    Add an expiration date or click limit to stay in control.
                  </p>
                </div>
              </div>

              {/* Mini Main Content Preview */}
              <div className="flex flex-col gap-4">
                <div className="relative overflow-hidden lp-panel-gradient rounded-2xl px-6 pt-6 pb-12 flex flex-wrap items-center justify-between gap-4">
                  <div aria-hidden="true" className="absolute inset-0 lp-panel-grid pointer-events-none" />
                  <div className="relative z-10 flex flex-col gap-1">
                    <span className="font-headline text-headline-sm sm:text-headline-md text-white">
                      Welcome back
                    </span>
                    <span className="font-body text-body-sm text-white/85">
                      Here is how your links are performing.
                    </span>
                  </div>
                  <Link
                    to="/dashboard"
                    className="relative z-10 rounded-lg bg-surface text-on-surface px-3.5 py-2 font-label text-label-md shadow-sm"
                  >
                    + Create link
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 -mt-8 px-2 sm:px-3 relative z-10">
                  {[
                    { label: 'Total links', val: '24', border: 'border-l-accent' },
                    { label: 'Total clicks', val: '6,614', border: 'border-l-accent-violet' },
                    { label: 'Active', val: '17', border: 'border-l-success' },
                    { label: 'Expired', val: '7', border: 'border-l-error' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`bg-surface rounded-lg border border-outline border-l-4 ${item.border} p-3.5 lp-card-shadow`}
                    >
                      <div className="font-label text-label-sm text-on-surface-muted">{item.label}</div>
                      <div className="font-headline text-headline-sm sm:text-headline-md text-on-surface tabular-nums">
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-4">
                  <div className="bg-surface rounded-xl border border-outline p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-title text-title-md text-on-surface">Recent links</span>
                      <span className="font-label text-label-sm text-accent">Live status</span>
                    </div>
                    {[
                      { url: 'lp.sh/launch-26', badge: 'Active', badgeCls: 'bg-tint-green text-ink-green', clicks: '4,284' },
                      { url: 'lp.sh/pricing-q4', badge: 'Active', badgeCls: 'bg-tint-green text-ink-green', clicks: '1,912' },
                      { url: 'lp.sh/beta-invite', badge: 'Limit reached', badgeCls: 'bg-tint-orange text-ink-orange', clicks: '500' },
                    ].map((row) => (
                      <div
                        key={row.url}
                        className="flex items-center justify-between gap-3 py-2 border-t border-outline/70"
                      >
                        <span className="font-mono text-mono-sm text-on-surface truncate">
                          {row.url}
                        </span>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className={`rounded-full px-2 py-0.5 font-label text-[11px] ${row.badgeCls}`}>
                            {row.badge}
                          </span>
                          <span className="font-label text-label-sm text-on-surface tabular-nums w-12 text-right">
                            {row.clicks}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-surface rounded-xl border border-outline p-4 flex flex-col items-center justify-center gap-2.5 text-center">
                    <div className="p-2 rounded-lg border border-outline bg-surface">
                      <QrCodeSvg value="lp.sh/launch-26" className="w-24 h-24" />
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface">lp.sh/launch-26</span>
                    <span className="font-label text-[11px] text-on-surface-subtle">Scan-ready QR</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURES SECTION */}
      <section id="features" className="py-16 sm:py-24 px-5 sm:px-6 lp-lavender-bg border-y border-outline/60">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-12">
          <div className="text-center max-w-[640px] mx-auto flex flex-col gap-3">
            <span className="font-label text-label-sm uppercase tracking-widest text-accent-violet font-semibold">
              Features
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Everything you need to share smarter
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Simple tools designed to shorten, customize, protect, and measure every link you share.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="bg-surface rounded-2xl border border-outline p-6 lp-card-shadow hover:border-accent/30 transition-colors flex flex-col gap-4"
              >
                <div className={`w-11 h-11 rounded-xl ${feat.tint} flex items-center justify-center shrink-0`}>
                  <Icon name={feat.icon} className="text-headline-md" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-headline-sm text-on-surface">{feat.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-12">
          <div className="text-center max-w-[600px] mx-auto flex flex-col gap-3">
            <span className="font-label text-label-sm uppercase tracking-widest text-ink-cyan font-semibold">
              How it works
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              From long URL to insight in 3 steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="relative rounded-2xl border border-outline bg-surface-subtle p-7 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl lp-gradient-bg text-white flex items-center justify-center shadow-sm">
                    <Icon name={step.icon} className="text-body-lg" />
                  </div>
                  <span className="font-mono text-headline-md lp-gradient-text font-bold">
                    {step.number}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-headline-sm text-on-surface">{step.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. STATISTICS SECTION */}
      <section className="py-16 sm:py-20 px-5 sm:px-6 lp-lavender-bg border-y border-outline/60">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="bg-surface rounded-2xl border border-outline p-6 lp-card-shadow flex flex-col gap-1 text-center"
            >
              <span className="font-display text-headline-lg lp-gradient-text font-bold tabular-nums">
                {stat.value}
              </span>
              <span className="font-title text-title-md text-on-surface">{stat.label}</span>
              <span className="font-label text-label-sm text-on-surface-subtle">{stat.detail}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 6. FAQ SECTION */}
      <section id="faq" className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[780px] mx-auto flex flex-col gap-10">
          <div className="text-center flex flex-col gap-3">
            <span className="font-label text-label-sm uppercase tracking-widest text-accent font-semibold">
              FAQ
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Frequently asked questions
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-outline bg-surface overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-title text-title-md text-on-surface">{item.q}</span>
                    <Icon
                      name={isOpen ? 'expand_less' : 'expand_more'}
                      className="text-body-lg text-on-surface-muted shrink-0"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-0 font-body text-body-sm text-on-surface-muted leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. CONTACT SECTION */}
      <section id="contact" className="py-16 sm:py-24 px-5 sm:px-6 lp-lavender-bg border-y border-outline/60">
        <div className="max-w-[1000px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="flex flex-col gap-4">
            <span className="font-label text-label-sm uppercase tracking-widest text-accent-violet font-semibold">
              Contact
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Have a question? Get in touch.
            </h2>
            <p className="font-body text-body-md text-on-surface-muted leading-relaxed">
              Whether you need help with custom links, analytics, or feedback on LinkPulse, send us
              a message and we will get back to you.
            </p>
            <div className="pt-2 flex flex-col gap-3">
              <div className="flex items-center gap-3 text-body-sm text-on-surface-muted">
                <span className="w-9 h-9 rounded-lg bg-tint-blue text-ink-blue flex items-center justify-center shrink-0">
                  <Icon name="mail" className="text-body-md" />
                </span>
                <span>support@linkpulse.app</span>
              </div>
              <div className="flex items-center gap-3 text-body-sm text-on-surface-muted">
                <span className="w-9 h-9 rounded-lg bg-tint-violet text-ink-violet flex items-center justify-center shrink-0">
                  <Icon name="schedule" className="text-body-md" />
                </span>
                <span>Typical response within 24 hours</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="bg-surface rounded-2xl border border-outline p-6 sm:p-7 lp-card-shadow flex flex-col gap-4"
          >
            {contactSent && (
              <div
                role="status"
                className="rounded-xl border border-success/25 bg-success-subtle px-4 py-3 flex items-center gap-2.5 text-on-success-subtle"
              >
                <Icon name="check_circle" className="text-body-md text-success shrink-0" />
                <span className="font-body text-body-sm">
                  Message sent! We will get back to you soon.
                </span>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-name" className="font-label text-label-md text-on-surface">
                Full name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Your name"
                className="w-full rounded-lg border border-outline bg-surface-subtle px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-email" className="font-label text-label-md text-on-surface">
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={contactForm.email}
                onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-outline bg-surface-subtle px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-message" className="font-label text-label-md text-on-surface">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={contactForm.message}
                onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="How can we help?"
                className="w-full rounded-lg border border-outline bg-surface-subtle px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <button
              type="submit"
              className="mt-1 w-full lp-gradient-btn text-on-primary rounded-full py-3 font-label text-label-lg"
            >
              Send message
            </button>
          </form>
        </div>
      </section>

      {/* 8. CTA SECTION */}
      <section className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[1200px] mx-auto">
          <div className="relative overflow-hidden lp-panel-gradient rounded-3xl px-8 py-14 sm:px-14 sm:py-16 text-center flex flex-col items-center gap-5">
            <div aria-hidden="true" className="absolute inset-0 lp-panel-grid pointer-events-none" />
            <div aria-hidden="true" className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div aria-hidden="true" className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-accent-cyan/25 blur-3xl pointer-events-none" />

            <h2 className="relative z-10 font-headline text-headline-lg-mobile sm:text-headline-lg text-white max-w-[600px]">
              Ready to shorten your first link?
            </h2>
            <p className="relative z-10 font-body text-body-md text-white/90 max-w-[500px]">
              Create your free LinkPulse account and start tracking clicks, QR codes, and link
              expiration rules in minutes.
            </p>
            <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="rounded-full bg-surface hover:bg-surface-subtle text-on-surface px-7 py-3 font-label text-label-lg shadow-sm transition-colors"
              >
                Get started for free
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-white/55 bg-slate-950/20 hover:bg-slate-950/30 text-white px-7 py-3 font-label text-label-lg transition-colors"
              >
                Log in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="border-t border-outline bg-surface-subtle px-5 sm:px-6 py-12">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-3">
            <Logo size="md" to="/" />
            <p className="font-body text-body-sm text-on-surface-muted max-w-[260px]">
              Modern URL shortening, QR codes, expiration controls, and clean click analytics.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle font-semibold">
              Product
            </span>
            <a href="#platform" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Platform
            </a>
            <a href="#features" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Features
            </a>
            <a href="#how-it-works" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              How it works
            </a>
            <a href="#faq" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              FAQ
            </a>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle font-semibold">
              Workspace
            </span>
            <Link to="/dashboard" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Dashboard
            </Link>
            <Link to="/links" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              My Links
            </Link>
            <Link to="/login" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Log in
            </Link>
            <Link to="/register" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Create account
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle font-semibold">
              Status pages
            </span>
            <Link to="/404" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              404 Link not found
            </Link>
            <Link to="/403" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              403 Access denied
            </Link>
            <Link to="/410" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              410 Link expired
            </Link>
            <Link to="/session-expired" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
              Session expired
            </Link>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto mt-10 pt-6 border-t border-outline flex flex-wrap items-center justify-between gap-4">
          <p className="font-label text-label-sm text-on-surface-muted">© 2026 LinkPulse</p>
          <p className="font-label text-label-sm text-on-surface-subtle">
            Short links, clear insights.
          </p>
        </div>
      </footer>
    </div>
  );
}
