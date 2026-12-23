import { Logo } from './Logo';

export function StatusPageLayout({ children }) {
  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen relative overflow-x-hidden flex flex-col justify-between items-center px-6 py-10">
      {/* Faint Dot Pattern & Soft Blurred Background Blobs */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none hero-dot-grid opacity-75" />
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-96 h-96 rounded-full bg-accent-violet/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-accent-cyan/10 blur-3xl" />
      </div>

      {/* Top Center: LinkPulse Logo */}
      <header className="relative z-10 flex items-center justify-center">
        <Logo size="md" to="/" />
      </header>

      {/* Center Card */}
      <main className="relative z-10 w-full flex-1 flex items-center justify-center py-8">
        <section className="w-full max-w-[560px] bg-surface border border-outline rounded-3xl lp-auth-card-shadow p-8 sm:p-12 flex flex-col items-center text-center">
          {children}
        </section>
      </main>

      {/* Bottom Center: Copyright */}
      <footer className="relative z-10 text-center">
        <p className="font-label text-label-sm text-on-surface-muted">© 2026 LinkPulse</p>
      </footer>
    </div>
  );
}
