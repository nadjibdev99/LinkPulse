import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { Logo } from './Logo';

const adminNav = [
  { to: '/admin', label: 'Overview', icon: 'grid_view', match: ['/admin'] },
  { to: '/admin/links', label: 'All links', icon: 'list', match: ['/admin/links'] },
  { to: '/admin/users', label: 'Users', icon: 'person', match: ['/admin/users'] },
];

export function AdminLayout({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const closeNavigation = () => setMobileOpen(false);
    window.addEventListener('lp-close-admin-navigation', closeNavigation);
    return () => window.removeEventListener('lp-close-admin-navigation', closeNavigation);
  }, []);

  const navContent = (
    <>
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none lp-sidebar-light-dots" />
      <div className="relative z-10 flex flex-col h-full p-4 gap-4 overflow-hidden">
        <div className="px-1 pt-1 flex items-start justify-between">
          <div className="flex flex-col gap-1.5">
            <Logo size="lg" to="/admin" />
            <p className="text-[11px] text-on-surface-muted leading-tight">Short links, clear insights</p>
          </div>
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu" className="lg:hidden w-8 h-8 rounded-lg text-on-surface-muted hover:bg-surface-muted flex items-center justify-center">
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <div className="mt-[15px] flex flex-col gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-muted px-1">ADMIN</span>
          <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
            {adminNav.map((item) => {
              const active = item.match.includes(pathname);
              return (
                <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} aria-current={active ? 'page' : undefined}
                  className={`h-12 rounded-xl px-3 flex items-center gap-3 relative font-label text-label-md transition-colors ${active ? 'lp-nav-active text-white' : 'text-on-surface-muted hover:bg-tint-blue hover:text-on-surface'}`}>
                  {active && <span aria-hidden="true" className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-white" />}
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-surface-muted text-on-surface-muted'}`}>
                    <Icon name={item.icon} className="text-body-md" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto rounded-xl bg-surface/80 border border-outline p-3.5 flex flex-col gap-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-muted">PLATFORM</span>
          {[
            ['Active links', '142', 'bg-emerald-500'],
            ['Limit reached', '18', 'bg-amber-500'],
            ['Expired', '31', 'bg-rose-500'],
            ['Disabled', '6', 'bg-slate-700'],
          ].map(([label, value, dot]) => (
            <div key={label} className="flex items-center justify-between text-[12px]">
              <span className="inline-flex items-center gap-2 text-on-surface-muted"><span className={`w-2 h-2 rounded-full ${dot}`} />{label}</span>
              <span className="font-semibold text-on-surface tabular-nums">{value}</span>
            </div>
          ))}
          <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-surface-muted">
            <div className="h-[6px] bg-emerald-500" style={{ width: '72%' }} />
            <div className="h-[6px] bg-amber-500" style={{ width: '9%' }} />
            <div className="h-[6px] bg-rose-500" style={{ width: '16%' }} />
            <div className="h-[6px] bg-slate-700" style={{ width: '3%' }} />
          </div>
        </div>

        <div className="pt-3 border-t border-outline flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full lp-gradient-bg text-white flex items-center justify-center font-label text-label-sm shrink-0">ND</div>
            <div className="min-w-0 flex flex-col"><span className="text-[13px] font-semibold text-on-surface truncate">Nadjib Dev</span><span className="text-[11px] text-on-surface-muted truncate">nadjib@example.com</span></div>
          </div>
          <button type="button" onClick={() => {
            window.localStorage.removeItem('lp_admin_session');
            navigate('/login');
          }} aria-label="Log out" className="w-8 h-8 rounded-lg text-on-surface-muted hover:bg-surface-muted hover:text-on-surface flex items-center justify-center shrink-0"><Icon name="logout" className="text-body-md" /></button>
        </div>
      </div>
    </>
  );

  return (
    <div className="lp-app-bg text-on-surface font-body antialiased min-h-screen flex flex-col lg:flex-row relative overflow-x-hidden">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0"><div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-accent/[0.06] blur-3xl" /></div>
      <div className="lg:hidden sticky top-0 z-30 bg-surface/90 backdrop-blur border-b border-outline px-4 py-3 flex items-center justify-between">
        <Logo size="md" to="/admin" />
        <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation menu" className="w-9 h-9 rounded-lg border border-outline bg-surface flex items-center justify-center text-on-surface"><Icon name="menu" className="text-body-lg" /></button>
      </div>
      {mobileOpen && <div className="lg:hidden fixed inset-0 z-40 bg-primary/40" onClick={() => setMobileOpen(false)} />}
      <aside className={`lg:hidden fixed top-0 left-0 bottom-0 w-[272px] z-50 lp-sidebar-light-bg border-r border-outline overflow-hidden flex-col lp-card-shadow transition-transform duration-200 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>{navContent}</aside>
      <aside className="hidden lg:flex fixed top-3 left-3 bottom-3 w-[260px] z-30 lp-sidebar-light-bg rounded-r-3xl rounded-l-2xl border border-outline overflow-hidden flex-col text-on-surface lp-card-shadow">{navContent}</aside>
      <div className="hidden lg:block w-[272px] shrink-0" aria-hidden="true" />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 relative z-10"><div className="max-w-[1200px] mx-auto flex flex-col gap-6">{children}</div></main>
    </div>
  );
}
