import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ClicksChart } from '../components/ClicksChart';
import { ColdStartBanner } from '../components/ColdStartBanner';
import { Icon } from '../components/Icon';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useLinks } from '../context/LinksContext';
import { DASHBOARD_CHART_SERIES } from '../data/mockLinks';

export function DashboardPage() {
  const {
    links,
    counts,
    copiedId,
    copyText,
    openCreateModal,
    openEditModal,
    openDeleteModal,
    openQrModal,
    status,
    reload,
  } = useLinks();
  const [period, setPeriod] = useState('7d');
  const isColdStart = status === 'coldStart';
  const viewState = isColdStart ? 'loading' : status === 'ready' ? 'default' : status;
  const [menuOpenId, setMenuOpenId] = useState(null);

  const recentLinks = links.slice(0, 5);

  return (
    <AppLayout showSidebarQuickCreate>
      {/* Cold Start Banner */}
      {isColdStart && <ColdStartBanner />}

      {/* Header Banner + Overlapping Stat Cards */}
      <div className="flex flex-col">
        <header className="relative overflow-hidden lp-panel-gradient rounded-xl px-6 sm:px-8 pt-7 sm:pt-8 pb-16 flex flex-wrap items-center justify-between gap-4">
          <div aria-hidden="true" className="absolute inset-0 lp-panel-grid pointer-events-none" />
          <div
            aria-hidden="true"
            className="absolute -top-16 -right-12 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 left-1/3 w-64 h-64 rounded-full bg-accent-cyan/20 blur-3xl pointer-events-none"
          />

          <div className="relative z-10 flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-on-primary">
              Welcome back, Nadjib
            </h1>
            <p className="font-body text-body-sm text-on-primary/90">
              Here is how your links are performing.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="relative z-10 shrink-0 inline-flex items-center gap-2 rounded-lg bg-surface hover:bg-surface-subtle text-on-surface px-4 py-2.5 font-label text-label-lg border border-surface shadow-sm transition-colors"
          >
            <Icon name="link" className="text-body-md" />
            <span>+ Create link</span>
          </button>
        </header>

        {/* 4 Stat Cards Overlapping Bottom Edge */}
        {viewState === 'loading' ? (
          <section
            aria-label="Loading metrics"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 -mt-8 px-2 sm:px-4 relative z-10"
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface rounded-lg border border-outline p-5 lp-card-shadow flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-2.5 flex-1">
                  <div className="h-3.5 w-20 rounded bg-surface-muted lp-skeleton" />
                  <div className="h-7 w-16 rounded bg-surface-muted lp-skeleton" />
                  <div className="h-3 w-24 rounded bg-surface-muted lp-skeleton" />
                </div>
                <div className="w-10 h-10 rounded-lg bg-surface-muted lp-skeleton shrink-0" />
              </div>
            ))}
          </section>
        ) : (
          <section
            aria-label="Key metrics"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 -mt-8 px-2 sm:px-4 relative z-10"
          >
            <StatCard
              label="Total links"
              value={
                viewState === 'error'
                  ? '--'
                  : viewState === 'empty'
                    ? '0'
                    : counts.total.toLocaleString()
              }
              sublabel={viewState === 'error' ? 'Unavailable' : 'All time'}
              valueClass={viewState === 'error' ? 'text-on-surface-subtle' : 'text-on-surface'}
              borderColor="border-l-accent"
              icon="link"
              iconBg="bg-tint-blue text-ink-blue"
            />
            <StatCard
              label="Total clicks"
              value={
                viewState === 'error'
                  ? '--'
                  : viewState === 'empty'
                    ? '0'
                    : counts.totalClicks.toLocaleString()
              }
              sublabel={
                viewState === 'error'
                  ? 'Unavailable'
                  : viewState === 'empty'
                    ? 'Last 7 days'
                    : '+18.4% vs last 7 days'
              }
              sublabelClass={
                viewState === 'default'
                  ? 'text-ink-green'
                  : 'text-on-surface-subtle'
              }
              valueClass={viewState === 'error' ? 'text-on-surface-subtle' : 'text-on-surface'}
              borderColor="border-l-accent-violet"
              icon="ads_click"
              iconBg="bg-tint-violet text-ink-violet"
            />
            <StatCard
              label="Active links"
              value={
                viewState === 'error'
                  ? '--'
                  : viewState === 'empty'
                    ? '0'
                    : counts.active.toLocaleString()
              }
              sublabel={viewState === 'error' ? 'Unavailable' : 'Working right now'}
              valueClass={viewState === 'error' ? 'text-on-surface-subtle' : 'text-on-surface'}
              borderColor="border-l-success"
              icon="check_circle"
              iconBg="bg-tint-green text-ink-green"
            />
            <StatCard
              label="Expired links"
              value={
                viewState === 'error'
                  ? '--'
                  : viewState === 'empty'
                    ? '0'
                    : counts.expiredCombined.toLocaleString()
              }
              sublabel={viewState === 'error' ? 'Unavailable' : 'Date passed or limit reached'}
              valueClass={viewState === 'error' ? 'text-on-surface-subtle' : 'text-on-surface'}
              borderColor="border-l-error"
              icon="schedule"
              iconBg="bg-tint-orange text-ink-orange"
            />
          </section>
        )}
      </div>

      {/* Main State Views */}
      {viewState === 'error' ? (
        <section
          role="alert"
          className="rounded-xl border border-error/25 bg-error-subtle px-6 py-14 flex flex-col items-center justify-center text-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center">
            <Icon name="warning" className="text-headline-md" />
          </div>
          <div className="flex flex-col gap-1 max-w-[360px]">
            <h2 className="font-headline text-headline-sm text-on-error-subtle">
              Something went wrong
            </h2>
            <p className="font-body text-body-sm text-on-error-subtle/90">
              We could not load your data.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-lg bg-surface hover:bg-surface-subtle border border-error/30 text-on-error-subtle px-4 py-2 font-label text-label-md transition-colors"
          >
            <Icon name="refresh" className="text-body-md" />
            <span>Retry</span>
          </button>
        </section>
      ) : viewState === 'loading' ? (
        <>
          <section
            aria-label="Loading chart"
            className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <div className="h-5 w-36 rounded bg-surface-muted lp-skeleton" />
                <div className="h-3.5 w-52 rounded bg-surface-muted lp-skeleton" />
              </div>
              <div className="h-9 w-56 rounded-lg bg-surface-muted lp-skeleton" />
            </div>
            <div className="w-full h-[230px] rounded-lg bg-surface-subtle border border-outline p-5 flex flex-col justify-between">
              <div className="h-px w-full bg-outline" />
              <div className="h-24 w-full rounded-lg bg-surface-muted lp-skeleton" />
              <div className="flex justify-between gap-4">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-3 w-12 rounded bg-surface-muted lp-skeleton" />
                ))}
              </div>
            </div>
          </section>

          <section
            aria-label="Loading recent links"
            className="bg-surface rounded-xl border border-outline lp-card-shadow overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-outline flex items-center justify-between gap-4">
              <div className="h-5 w-32 rounded bg-surface-muted lp-skeleton" />
              <div className="h-4 w-24 rounded bg-surface-muted lp-skeleton" />
            </div>
            <div className="divide-y divide-outline">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-surface-muted lp-skeleton shrink-0" />
                    <div className="flex flex-col gap-2 flex-1">
                      <div className="h-4 w-36 rounded bg-surface-muted lp-skeleton" />
                      <div className="h-3 w-64 max-w-full rounded bg-surface-muted lp-skeleton" />
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-5 shrink-0">
                    <div className="h-5 w-16 rounded-full bg-surface-muted lp-skeleton" />
                    <div className="h-4 w-20 rounded bg-surface-muted lp-skeleton" />
                    <div className="w-8 h-8 rounded-lg bg-surface-muted lp-skeleton" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Chart Card */}
          <ClicksChart
            seriesMap={DASHBOARD_CHART_SERIES}
            period={period}
            onPeriodChange={setPeriod}
            subtitle="Number of clicks on all your links"
            empty={viewState === 'empty'}
            emptyAction={
              <div className="h-[220px] rounded-lg border border-dashed border-outline bg-surface-subtle flex flex-col items-center justify-center gap-2 text-center p-6">
                <div className="w-11 h-11 rounded-lg bg-surface-muted text-on-surface-subtle flex items-center justify-center">
                  <Icon name="bar_chart" className="text-headline-md" />
                </div>
                <span className="font-label text-label-lg text-on-surface-muted">
                  No clicks yet
                </span>
              </div>
            }
          />

          {/* Recent Links Card */}
          <section className="bg-surface rounded-xl border border-outline lp-card-shadow">
            <div className="px-6 py-5 border-b border-outline flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-sm text-on-surface">Recent links</h2>
              {viewState !== 'empty' && (
                <Link
                  to="/links"
                  className="inline-flex items-center gap-1 font-label text-label-md text-accent hover:text-accent-violet transition-colors"
                >
                  <span>View all links</span>
                  <Icon name="arrow_forward" className="text-body-sm" />
                </Link>
              )}
            </div>

            {viewState === 'empty' || recentLinks.length === 0 ? (
              <div className="px-6 py-12 flex flex-col items-center justify-center text-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-tint-blue text-ink-blue flex items-center justify-center">
                  <Icon name="link" className="text-headline-lg" />
                </div>
                <div className="flex flex-col gap-1 max-w-[360px]">
                  <h3 className="font-title text-title-md text-on-surface">No links yet</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Create your first short link to start tracking clicks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="lp-nav-active text-on-primary rounded-lg px-5 py-2.5 font-label text-label-lg inline-flex items-center gap-2"
                >
                  <Icon name="add" className="text-body-md" />
                  <span>Create first link</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-outline">
                {recentLinks.map((link) => {
                  const isCopied = copiedId === link.id;
                  const menuOpen = menuOpenId === link.id;
                  return (
                    <div
                      key={link.id}
                      className="px-5 sm:px-6 py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-surface-subtle/60 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-surface-muted text-on-surface-muted flex items-center justify-center shrink-0">
                          <Icon name="link" className="text-body-lg" />
                        </div>
                        <div className="min-w-0 flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5">
                            <Link
                              to={`/links/${link.id}`}
                              className="font-mono text-mono-md text-on-surface hover:text-accent transition-colors truncate"
                            >
                              {link.shortUrl}
                            </Link>
                            <button
                              type="button"
                              onClick={() => copyText(`https://${link.shortUrl}`, link.id)}
                              aria-label={isCopied ? `Copied ${link.shortUrl}` : `Copy ${link.shortUrl}`}
                              className={`w-6 h-6 rounded-sm flex items-center justify-center transition-colors shrink-0 ${
                                isCopied
                                  ? 'bg-tint-blue text-ink-blue'
                                  : 'hover:bg-surface-muted text-on-surface-subtle hover:text-on-surface'
                              }`}
                            >
                              <Icon
                                name={isCopied ? 'check' : 'content_copy'}
                                className="text-body-sm"
                              />
                            </button>
                          </div>
                          <span className="font-body text-body-sm text-on-surface-subtle truncate">
                            {link.destination}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:gap-5 shrink-0 ml-12 sm:ml-0">
                        <StatusBadge status={link.status} />
                        <div className="flex items-center gap-1.5 text-on-surface-muted min-w-[84px] justify-end">
                          <Icon name="bar_chart" className="text-body-md" />
                          <span className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                            {link.clicks.toLocaleString()} clicks
                          </span>
                        </div>
                        <div className="relative">
                          <button
                            type="button"
                            aria-expanded={menuOpen}
                            aria-label="More actions"
                            onClick={() => setMenuOpenId(menuOpen ? null : link.id)}
                            className="w-8 h-8 rounded-lg hover:bg-surface-muted text-on-surface-muted hover:text-on-surface flex items-center justify-center transition-colors"
                          >
                            <Icon name="more_horiz" className="text-body-lg" />
                          </button>

                          {menuOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setMenuOpenId(null)}
                              />
                              <div
                                role="menu"
                                className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-outline bg-surface py-1.5 lp-menu-shadow flex flex-col"
                              >
                                <Link
                                  to={`/links/${link.id}`}
                                  role="menuitem"
                                  onClick={() => setMenuOpenId(null)}
                                  className="w-full px-3.5 py-2 flex items-center gap-2.5 font-label text-label-md text-on-surface hover:bg-surface-subtle text-left"
                                >
                                  <Icon name="bar_chart" className="text-body-md text-on-surface-muted" />
                                  <span>Statistics</span>
                                </Link>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMenuOpenId(null);
                                    openQrModal(link);
                                  }}
                                  className="w-full px-3.5 py-2 flex items-center gap-2.5 font-label text-label-md text-on-surface hover:bg-surface-subtle text-left"
                                >
                                  <Icon name="qr_code" className="text-body-md text-on-surface-muted" />
                                  <span>QR code</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMenuOpenId(null);
                                    openEditModal(link);
                                  }}
                                  className="w-full px-3.5 py-2 flex items-center gap-2.5 font-label text-label-md text-on-surface hover:bg-surface-subtle text-left"
                                >
                                  <Icon name="edit" className="text-body-md text-on-surface-muted" />
                                  <span>Edit</span>
                                </button>
                                <div className="my-1 border-t border-outline" />
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMenuOpenId(null);
                                    openDeleteModal(link);
                                  }}
                                  className="w-full px-3.5 py-2 flex items-center gap-2.5 font-label text-label-md text-error hover:bg-error-subtle/60 text-left"
                                >
                                  <Icon name="delete" className="text-body-md text-error" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

    </AppLayout>
  );
}
