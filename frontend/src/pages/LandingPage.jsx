import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { CtaFooter } from '../components/landing/CtaFooter';
import { DashboardPreview } from '../components/landing/DashboardPreview';
import { UrlShortener } from '../components/landing/UrlShortener';

const NAV_LINKS = [
  { href: '#platform', label: 'Platform' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#contact', label: 'Contact' },
];

const FEATURES = [
  { icon: 'edit', title: 'Custom short links', description: 'Replace random strings with readable aliases that match your campaign or product name.', tint: 'bg-tint-blue text-ink-blue' },
  { icon: 'calendar_today', title: 'Expiration by date or clicks', description: 'Automatically retire links after a scheduled timestamp or once a click threshold is reached.', tint: 'bg-tint-orange text-ink-orange' },
  { icon: 'bar_chart', title: 'Click analytics', description: 'Break down every visit by browser, operating system, and country in real time.', tint: 'bg-tint-green text-ink-green' },
  { icon: 'qr_code_2', title: 'QR codes', description: 'Generate high-resolution QR codes for every link, ready to download for print or slides.', tint: 'bg-tint-cyan text-ink-cyan' },
  { icon: 'verified_user', title: 'Link safety checks', description: 'Unsafe destinations and redirect loops are rejected before a link is created.', tint: 'bg-tint-pink text-ink-pink' },
  { icon: 'dashboard', title: 'Personal dashboard', description: 'Search, edit destinations, pause expired links, and organize campaigns from one clean view.', tint: 'bg-tint-violet text-ink-violet' },
];

const STEPS = [
  { number: '1', icon: 'add_link', title: 'Paste your link', description: 'Drop any long URL into the shortener. We validate the destination and generate a Base62 code instantly.' },
  { number: '2', icon: 'tune', title: 'Customize it', description: 'Set a custom alias, add an expiration date or click cap, and download a matching QR code.' },
  { number: '3', icon: 'insights', title: 'Share and track', description: 'Publish your short link anywhere and watch browser, OS, and country analytics update live.' },
];

const STATS = [
  { value: '302', label: 'fast redirects' },
  { value: '410', label: 'expired-link page' },
  { value: 'Base62', label: 'unique codes' },
];

const FAQS = [
  { q: 'Is it free?', a: 'Yes. LinkPulse is free to use, with custom aliases, QR codes and click analytics.' },
  { q: 'What happens when a link expires?', a: 'Visitors see a 410 page explaining that the link is no longer active.' },
  { q: 'What analytics are collected on each click?', a: 'Time, browser, operating system, and country.' },
  { q: 'Can I edit a destination URL after sharing?', a: 'Yes. Edit the destination from your dashboard. The short link stays the same.' },
];

const CONTACT_FIELDS = [
  { key: 'name', label: 'Name', type: 'text', placeholder: 'Your name' },
  { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
  { key: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?' },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);
  const [contactErrors, setContactErrors] = useState({});

  // Reveal each section once, the first time it scrolls into view
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('lp-in');
          observer.unobserve(entry.target);
        }),
      { threshold: 0.08 },
    );
    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleContactChange = (key, value) => {
    setContactForm((f) => ({ ...f, [key]: value }));
    setContactErrors((errors) => ({ ...errors, [key]: '' }));
    setContactSent(false);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const { name, email, message } = contactForm;
    const errors = {};
    if (!name.trim()) errors.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address.';
    if (message.trim().length < 10) errors.message = 'Write a message of at least 10 characters.';
    setContactErrors(errors);
    // No email backend yet: a valid form only shows how to reach us
    setContactSent(Object.keys(errors).length === 0);
  };

  return (
    <div className="lp-motion min-h-screen bg-surface text-on-surface font-body overflow-x-hidden">
      {/* Header Navigation */}
      <header className="lp-fade sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-outline/80">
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
              className="font-label text-label-md text-on-surface rounded-full border border-outline bg-surface hover:bg-surface-muted px-4 py-2 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="lp-gradient-btn text-on-primary rounded-full px-5 py-2 font-label text-label-md inline-flex items-center justify-center"
            >
              Sign up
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
                Sign up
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

        <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center flex flex-col items-center lp-enter">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/90 px-3.5 py-1.5 font-label text-label-sm text-ink-blue shadow-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-accent-cyan" />
            <span>302 redirects and click analytics</span>
          </span>

          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-surface max-w-[820px] tracking-tight">
            Shorten links.{' '}
            <span className="lp-gradient-text-cyan">Track every click.</span>
          </h1>

          <p className="mt-5 font-body text-body-md sm:text-body-lg text-on-surface-muted max-w-[600px]">
            Create clean short links in seconds, set custom expiration rules, and monitor real-time
            click analytics in one place.
          </p>

          <UrlShortener />

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="lp-gradient-btn text-on-primary rounded-full px-7 py-3 font-label text-label-lg inline-flex items-center gap-2"
            >
              <span>Get started free</span>
              <Icon name="arrow_forward" className="text-body-md" />
            </Link>
            <Link
              to={{ hash: '#how-it-works' }}
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView()}
              className="rounded-full border border-outline bg-surface hover:bg-surface-subtle text-on-surface px-7 py-3 font-label text-label-lg inline-flex items-center gap-2 transition-colors"
            >
              <span>See how it works</span>
            </Link>
          </div>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 font-label text-label-md text-on-surface-muted">
            {[['bolt', '302 fast redirects', 'text-accent'], ['link_off', '410 page for expired links', 'text-accent-violet'], ['qr_code_2', 'QR code for every link', 'text-ink-cyan']].map(([icon, text, color]) => (
              <li key={text} className="flex items-center gap-1.5">
                <Icon name={icon} className={color} />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <DashboardPreview />

      {/* 3. FEATURES SECTION */}
      <section data-reveal id="features" className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-12">
          <div className="max-w-[520px] flex flex-col gap-3">
            <span className="w-fit rounded-full bg-tint-blue px-3 py-1 font-label text-label-sm uppercase text-ink-blue">
              Features
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Everything you need
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Built for teams and creators who want reliable short links without bloated dashboards.
            </p>
          </div>

          <div className="lp-stagger grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="bg-surface rounded-2xl border border-outline p-6 lp-card-shadow lp-hover flex flex-col gap-4"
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
      <section data-reveal id="how-it-works" className="py-16 sm:py-24 px-5 sm:px-6 lp-app-bg">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-12">
          <div className="max-w-[520px] flex flex-col gap-3">
            <span className="w-fit rounded-full bg-tint-blue px-3 py-1 font-label text-label-sm uppercase text-ink-blue">
              How it works
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              How it works
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">Go from a long destination URL to a tracked short link in three steps.</p>
          </div>

          <div className="lp-stagger relative grid grid-cols-1 md:grid-cols-3 gap-6">
            <div aria-hidden="true" className="hidden md:block absolute inset-x-16 top-1/2 border-t-2 border-dashed border-accent/30" />
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="lp-hover relative rounded-2xl border border-outline bg-surface lp-card-shadow p-7 flex flex-col gap-4"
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
      <section data-reveal className="py-10 px-5 sm:px-6 bg-gradient-to-r from-dark-navy to-dark-violet">
        <div className="max-w-[1000px] mx-auto grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/15 text-center">
          {STATS.map((stat) => (
            <div key={stat.label} className="py-4 sm:py-0 flex items-baseline justify-center gap-3">
              <span className="font-mono text-headline-lg bg-gradient-to-r from-accent-cyan to-accent-violet bg-clip-text text-transparent">
                {stat.value}
              </span>
              <span className="font-label text-label-lg text-white">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 6. FAQ SECTION */}
      <section data-reveal id="faq" className="py-16 sm:py-24 px-5 sm:px-6 lp-app-bg">
        <div className="max-w-[780px] mx-auto flex flex-col gap-10">
          <div className="text-center flex flex-col gap-3">
            <span className="mx-auto w-fit rounded-full bg-tint-blue px-3 py-1 font-label text-label-sm uppercase text-ink-blue">
              FAQ
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Frequently asked questions
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">Quick answers about LinkPulse pricing, expiration rules, and analytics.</p>
          </div>

          <div className="rounded-2xl border border-outline bg-surface lp-card-shadow divide-y divide-outline">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    id={`faq-button-${idx}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-title text-title-md text-on-surface">{item.q}</span>
                    <Icon
                      name="expand_more"
                      className={`text-body-lg shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-accent' : 'text-on-surface-muted'}`}
                    />
                  </button>
                  <div
                    id={`faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`faq-button-${idx}`}
                    className={`grid transition-all duration-300 motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr] opacity-100 visible' : 'grid-rows-[0fr] opacity-0 invisible'}`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-6 pb-5 font-body text-body-sm text-on-surface-muted leading-relaxed">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. CONTACT SECTION */}
      <section data-reveal id="contact" className="py-16 sm:py-24 px-5 sm:px-6 bg-surface">
        <div className="max-w-[1000px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="flex flex-col gap-4">
            <span className="w-fit rounded-full bg-tint-blue px-3 py-1 font-label text-label-sm uppercase text-ink-blue">
              Contact
            </span>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              Get in touch
            </h2>
            <p className="font-body text-body-md text-on-surface-muted leading-relaxed">
              Questions about custom domains, higher rate limits, or team workspaces? Send us a note and
              we will reply within one business day.
            </p>
            <div className="pt-2 flex flex-col gap-3">
              <div className="flex items-center gap-3 text-body-sm text-on-surface-muted">
                <span className="w-9 h-9 rounded-lg bg-tint-blue text-ink-blue flex items-center justify-center shrink-0">
                  <Icon name="mail" className="text-body-md" />
                </span>
                <span>hello@linkpulse.io</span>
              </div>
              <div className="flex items-center gap-3 text-body-sm text-on-surface-muted">
                <span className="w-9 h-9 rounded-lg bg-tint-violet text-ink-violet flex items-center justify-center shrink-0">
                  <Icon name="schedule" className="text-body-md" />
                </span>
                <span>Reply within one business day</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            noValidate
            className="bg-surface rounded-2xl border border-outline p-6 sm:p-7 lp-card-shadow flex flex-col gap-4"
          >
            {contactSent && (
              <div
                role="status"
                className="rounded-xl border border-accent/25 bg-tint-blue px-4 py-3 flex items-center gap-2.5 text-ink-blue"
              >
                <Icon name="info" className="text-body-md text-ink-blue shrink-0" />
                <span className="font-body text-body-sm">
                  Sending is not available yet. Please email hello@linkpulse.io.
                </span>
              </div>
            )}
            {CONTACT_FIELDS.map(({ key, label, type, placeholder }) => {
              const Field = type === 'textarea' ? 'textarea' : 'input';
              const error = contactErrors[key];
              return (
                <div key={key} className="flex flex-col gap-1.5">
                  <label htmlFor={`contact-${key}`} className="font-label text-label-md text-on-surface">
                    {label}
                  </label>
                  <Field
                    id={`contact-${key}`}
                    type={type === 'textarea' ? undefined : type}
                    rows={type === 'textarea' ? 4 : undefined}
                    value={contactForm[key]}
                    onChange={(e) => handleContactChange(key, e.target.value)}
                    placeholder={placeholder}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `contact-${key}-error` : undefined}
                    className={`w-full rounded-lg border bg-surface-subtle px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-subtle transition focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 ${error ? 'border-error' : 'border-outline'}`}
                  />
                  {error && (
                    <span id={`contact-${key}-error`} role="alert" className="font-label text-label-sm text-error">
                      {error}
                    </span>
                  )}
                </div>
              );
            })}
            <button
              type="submit"
              className="mt-1 w-full lp-gradient-btn text-on-primary rounded-full py-3 font-label text-label-lg"
            >
              Send message
            </button>
          </form>
        </div>
      </section>

      <CtaFooter />
    </div>
  );
}
