import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLinks } from '../context/LinksContext';
import { Icon } from './Icon';
import { Logo } from './Logo';

export function AppLayout({ children, showSidebarQuickCreate = false }) {
  const { pathname } = useLocation();
  const { counts, openCreateModal } = useLinks();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDashboard = pathname === '/dashboard';
  const isMyLinks = pathname.startsWith('/links');

  const total = Math.max(counts.active + counts.limitReached + counts.expired, 1);
  const activePct = ((counts.active / total) * 100).toFixed(1);
  const limitPct = ((counts.limitReached / total) * 100).toFixed(1);
  const expiredPct = ((counts.expired / total) * 100).toFixed(1);

  const sidebarContent = (
    <>
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none lp-sidebar-light-dots" />
      <div
        aria-hidden="true"
        className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-accent/10 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-accent-violet/10 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 flex flex-col h-full p-4 gap-4 overflow-y-auto">
        {/* 1. Logo + Tagline */}
        <div className="px-1 pt-1 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <Logo size="lg" to="/" />
            <p className="text-[11px] text-on-surface-muted leading-tight">
              Short links, clear insights
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden w-8 h-8 rounded-lg text-on-surface-muted hover:bg-surface-muted flex items-center justify-center"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        {/* 2. Optional Quick Create Button */}
        {showSidebarQuickCreate && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openCreateModal();
            }}
            className="w-full lp-gradient-bg text-white rounded-xl py-2.5 px-4 flex items-center justify-center gap-2 font-label text-label-md shadow-[0_8px_20px_-4px_rgba(37,99,235,0.38),0_4px_12px_-2px_rgba(124,58,237,0.24)] hover:opacity-95 transition-opacity"
          >
            <Icon name="add" className="text-body-md" />
            <span>Create link</span>
          </button>
        )}

        {/* 3. Section Label & Menu Items */}
        <div className={`flex flex-col gap-2 ${showSidebarQuickCreate ? 'pt-1' : 'mt-[15px]'}`}>
          <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-muted px-1">
            MENU
          </span>
          <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              aria-current={isDashboard ? 'page' : undefined}
              className={`h-12 rounded-xl px-3 flex items-center gap-3 relative font-label text-label-md transition-colors ${
                isDashboard
                  ? 'lp-nav-active text-white'
                  : 'text-on-surface-muted hover:bg-tint-blue hover:text-on-surface'
              }`}
            >
              {isDashboard && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-white"
                />
              )}
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isDashboard
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-muted text-on-surface-muted'
                }`}
              >
                <Icon name="home" className="text-body-md" />
              </span>
              <span>Dashboard</span>
            </Link>

            <Link
              to="/links"
              onClick={() => setMobileOpen(false)}
              aria-current={isMyLinks ? 'page' : undefined}
              className={`h-12 rounded-xl px-3 flex items-center gap-3 relative font-label text-label-md transition-colors ${
                isMyLinks
                  ? 'lp-nav-active text-white'
                  : 'text-on-surface-muted hover:bg-tint-blue hover:text-on-surface'
              }`}
            >
              {isMyLinks && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-white"
                />
              )}
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isMyLinks
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-muted text-on-surface-muted'
                }`}
              >
                <Icon name="link" className="text-body-md" />
              </span>
              <span>My Links</span>
            </Link>
          </nav>
        </div>

        {/* 4. Links at a Glance Card */}
        <div className="mt-auto rounded-xl bg-surface/80 border border-outline p-3.5 flex flex-col gap-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-muted">
            Your links
          </span>
          <div className="flex flex-col gap-1.5 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Active
              </span>
              <span className="font-semibold text-on-surface tabular-nums">{counts.active}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Limit reached
              </span>
              <span className="font-semibold text-on-surface tabular-nums">
                {counts.limitReached}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Expired
              </span>
              <span className="font-semibold text-on-surface tabular-nums">{counts.expired}</span>
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-surface-muted">
            <div className="h-full bg-emerald-500" style={{ width: `${activePct}%` }} />
            <div className="h-full bg-amber-500" style={{ width: `${limitPct}%` }} />
            <div className="h-full bg-rose-500" style={{ width: `${expiredPct}%` }} />
          </div>
        </div>

        {/* 5. Tip Card */}
        <div className="rounded-xl lp-tip-card-light p-3.5 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <Icon name="lightbulb" className="text-body-md text-amber-600" />
            <span className="text-[12px] font-semibold text-on-surface">Tip</span>
          </div>
          <p className="text-[11px] leading-relaxed text-on-surface-muted">
            Add an expiration date or a click limit to keep your links under control.
          </p>
        </div>

        {/* 6. User Block */}
        <div className="pt-3 border-t border-outline flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full lp-gradient-bg text-white flex items-center justify-center font-label text-label-sm shrink-0">
              ND
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="text-[13px] font-semibold text-on-surface truncate">Nadjib Dev</span>
              <span className="text-[11px] text-on-surface-muted truncate">nadjib@example.com</span>
            </div>
          </div>
          <Link
            to="/login"
            aria-label="Log out"
            className="w-8 h-8 rounded-lg text-on-surface-muted hover:bg-surface-muted hover:text-on-surface flex items-center justify-center shrink-0 transition-colors"
          >
            <Icon name="logout" className="text-body-md" />
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <div className="lp-app-bg text-on-surface font-body antialiased min-h-screen flex flex-col lg:flex-row relative overflow-x-hidden">
      {/* Soft Blurred Background Blobs */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-accent/[0.06] blur-3xl" />
        <div className="absolute -bottom-24 left-[200px] w-[420px] h-[420px] rounded-full bg-accent-violet/[0.06] blur-3xl" />
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-30 bg-surface/90 backdrop-blur border-b border-outline px-4 py-3 flex items-center justify-between">
        <Logo size="md" to="/" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="w-9 h-9 rounded-lg border border-outline bg-surface flex items-center justify-center text-on-surface"
        >
          <Icon name="menu" className="text-body-lg" />
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-primary/40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`lg:hidden fixed top-0 left-0 bottom-0 w-[272px] z-50 lp-sidebar-light-bg border-r border-outline overflow-hidden flex flex-col lp-card-shadow transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Desktop Floating Light Left Sidebar (260px) */}
      <aside className="hidden lg:flex fixed top-3 left-3 bottom-3 w-[260px] z-30 lp-sidebar-light-bg rounded-r-3xl rounded-l-2xl border border-outline overflow-hidden flex-col text-on-surface lp-card-shadow">
        {sidebarContent}
      </aside>
      <div className="hidden lg:block w-[272px] shrink-0" aria-hidden="true" />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 relative z-10">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
