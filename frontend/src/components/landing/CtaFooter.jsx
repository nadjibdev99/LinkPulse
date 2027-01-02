import { Link } from 'react-router-dom';
import { Logo } from '../Logo';

// Entries without an href have no page yet, so they are plain text
const COLUMNS = {
  Product: [['Platform', '#platform'], ['Features', '#features'], ['How it works', '#how-it-works']],
  Resources: [['FAQ', '#faq'], ['Contact', '#contact'], ['Status']],
  Legal: [['Privacy Policy'], ['Terms of Service'], ['Abuse Report']],
};

export function CtaFooter() {
  return (
    <>
      <section data-reveal className="lp-app-bg py-16 px-5 sm:px-6">
        <div className="max-w-[1100px] mx-auto rounded-3xl bg-gradient-to-r from-accent via-accent-violet to-ink-cyan p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left text-white shadow-xl">
          <div>
            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg">Ready to shorten your first link?</h2>
            <p className="mt-2 text-body-md">Create a free account in seconds and start tracking every click.</p>
          </div>
          <Link to="/register" className="shrink-0 rounded-xl bg-surface text-on-surface px-7 py-3 font-label text-label-lg transition-transform hover:-translate-y-0.5">Sign up</Link>
        </div>
      </section>
      <footer data-reveal className="border-t-2 border-accent-cyan/40 px-5 sm:px-6 py-10">
        <div className="max-w-[1100px] mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-3">
            <Logo />
            <p className="text-body-sm text-on-surface-muted">Clean short links, expiration rules, and real-time click analytics.</p>
          </div>
          {Object.entries(COLUMNS).map(([title, items]) => (
            <div key={title} className="flex flex-col gap-2 text-body-sm text-on-surface-muted">
              <span className="text-title-md text-on-surface">{title}</span>
              {items.map(([label, href]) =>
                href ? <a key={label} href={href} className="hover:text-on-surface">{label}</a> : <span key={label}>{label}</span>,
              )}
            </div>
          ))}
        </div>
        <div className="max-w-[1100px] mx-auto mt-8 pt-5 border-t border-outline flex justify-between gap-4 text-label-sm text-on-surface-muted">
          <span>© 2026 LinkPulse</span>
          <span className="flex gap-4"><span>X</span><span>GitHub</span><span>LinkedIn</span></span>
        </div>
      </footer>
    </>
  );
}
