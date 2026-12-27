import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ClicksChart } from '../components/ClicksChart';
import { ColdStartBanner } from '../components/ColdStartBanner';
import { Icon } from '../components/Icon';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useLinks } from '../context/LinksContext';
import { LINK_STATS_SERIES } from '../data/mockLinks';

const DEFAULT_BROWSERS = [
  { name: 'Chrome', count: 2310, pct: 54 },
  { name: 'Safari', count: 820, pct: 19 },
  { name: 'Firefox', count: 540, pct: 13 },
  { name: 'Edge', count: 410, pct: 10 },
  { name: 'Other', count: 204, pct: 4 },
];

const DEFAULT_OS = [
  { name: 'Windows', count: 1540, pct: 36 },
  { name: 'Android', count: 1390, pct: 32 },
  { name: 'iOS', count: 760, pct: 18 },
  { name: 'macOS', count: 420, pct: 10 },
  { name: 'Linux', count: 174, pct: 4 },
];

const DEFAULT_COUNTRIES = [
  { code: 'DZ', name: 'Algeria', count: 2485, pct: 58 },
  { code: 'FR', name: 'France', count: 770, pct: 18 },
  { code: 'MA', name: 'Morocco', count: 430, pct: 10 },
  { code: 'TN', name: 'Tunisia', count: 300, pct: 7 },
  { code: '--', name: 'Other', count: 299, pct: 7 },
];

const DEFAULT_RECENT_CLICKS = [
  { time: 'Nov 18, 14:32', country: 'Algeria', browser: 'Chrome', os: 'Windows' },
  { time: 'Nov 18, 14:30', country: 'France', browser: 'Safari', os: 'iOS' },
  { time: 'Nov 18, 14:27', country: 'Algeria', browser: 'Chrome', os: 'Android' },
  { time: 'Nov 18, 14:21', country: 'Morocco', browser: 'Firefox', os: 'Windows' },
  { time: 'Nov 18, 14:18', country: 'Algeria', browser: 'Edge', os: 'Windows' },
];

export function LinkStatsPage() {
  const { id } = useParams();
  const { links, copiedId, copyText, openEditModal, openDeleteModal, openQrModal, status, reload } = useLinks();
  const [period, setPeriod] = useState('7d');
  const isColdStart = status === 'coldStart';
  const viewState = isColdStart ? 'loading' : status === 'error' || status === 'loading' ? status : 'default';

  const link = links.find((l) => l.id === id);

  if (!link && viewState === 'default') {
    return (
      <AppLayout>
        <div className="bg-surface rounded-xl border border-outline p-12 text-center flex flex-col items-center gap-4">
          <h1 className="font-headline text-headline-sm text-on-surface">Link not found</h1>
          <Link to="/links" className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2.5 font-label text-label-md">
            Back to links
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isCopied = copiedId === link?.id;
  const noClicks = link?.clicks === 0;
  const geoUnavailable = Boolean(link?.geoUnavailable);
  const browsers = link?.browsers || DEFAULT_BROWSERS;
  const osList = link?.os || DEFAULT_OS;
  const countries = link?.countries || DEFAULT_COUNTRIES;
  const recentClicks = link?.recentClicks || DEFAULT_RECENT_CLICKS;

  return (
    <AppLayout>
      {isColdStart && <ColdStartBanner />}

      {/* Back Link */}
      <div className="flex items-center">
        <Link
          to="/links"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors"
        >
          <Icon name="arrow_back" className="text-body-md" />
          <span>Back to links</span>
        </Link>
      </div>

      {viewState === 'error' ? (
        <section
          role="alert"
          className="rounded-xl border border-error/25 bg-error-subtle px-6 py-20 flex flex-col items-center justify-center text-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center">
            <Icon name="warning" className="text-headline-md" />
          </div>
          <div className="flex flex-col gap-1 max-w-[360px]">
            <h1 className="font-headline text-headline-sm text-on-error-subtle">
              Something went wrong
            </h1>
            <p className="font-body text-body-sm text-on-error-subtle/90">
              We could not load the statistics.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-4 py-2 font-label text-label-md text-on-surface transition-colors"
          >
            <Icon name="refresh" className="text-body-md" />
            <span>Retry</span>
          </button>
        </section>
      ) : viewState === 'loading' ? (
        <div className="flex flex-col gap-6 animate-pulse" aria-busy="true">
          <section className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 flex-1">
              <div className="w-14 h-14 rounded-xl bg-surface-muted shrink-0" />
              <div className="flex flex-col gap-2.5 flex-1 max-w-[440px]">
                <div className="flex items-center gap-3">
                  <div className="h-6 w-44 rounded-md bg-surface-muted" />
                  <div className="h-5 w-14 rounded-full bg-surface-muted" />
                </div>
                <div className="h-4 w-72 max-w-full rounded-md bg-surface-muted" />
                <div className="h-3.5 w-36 rounded-md bg-surface-muted" />
                <div className="flex items-center gap-2 pt-1">
                  <div className="h-6 w-28 rounded-lg bg-surface-muted" />
                  <div className="h-6 w-32 rounded-lg bg-surface-muted" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="w-24 h-24 rounded-lg bg-surface-muted" />
              <div className="h-20 border-l border-outline" />
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-surface-muted" />
                <div className="w-9 h-9 rounded-lg bg-surface-muted" />
                <div className="w-24 h-9 rounded-lg bg-surface-muted" />
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface rounded-lg border border-outline border-l-4 border-l-outline p-5 lp-card-shadow flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-2">
                  <div className="h-3.5 w-20 rounded bg-surface-muted" />
                  <div className="h-7 w-16 rounded bg-surface-muted" />
                  <div className="h-3 w-24 rounded bg-surface-muted" />
                </div>
                <div className="w-10 h-10 rounded-lg bg-surface-muted shrink-0" />
              </div>
            ))}
          </section>

          <section className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="h-5 w-36 rounded bg-surface-muted" />
                <div className="h-4 w-48 rounded bg-surface-muted" />
              </div>
              <div className="h-9 w-52 rounded-lg bg-surface-muted" />
            </div>
            <div className="h-[240px] w-full rounded-lg bg-surface-muted/70" />
          </section>
        </div>
      ) : (
        <>
          {/* Link Header Card */}
          <section
            aria-label="Link details"
            className="bg-surface rounded-xl border border-outline p-5 sm:p-6 lp-card-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <div className="w-14 h-14 rounded-xl bg-surface-muted text-on-surface-muted flex items-center justify-center shrink-0">
                <Icon name="link" className="text-headline-sm" />
              </div>
              <div className="min-w-0 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-mono text-headline-sm text-on-surface">{link.shortUrl}</h1>
                  <button
                    type="button"
                    onClick={() => copyText(`https://${link.shortUrl}`, link.id)}
                    aria-label={isCopied ? 'Copied short link' : 'Copy short link'}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                      isCopied
                        ? 'bg-tint-blue text-ink-blue'
                        : 'hover:bg-surface-muted text-on-surface-subtle hover:text-on-surface'
                    }`}
                  >
                    <Icon name={isCopied ? 'check' : 'content_copy'} className="text-body-md" />
                  </button>
                  <StatusBadge status={link.status} />
                </div>

                <a
                  href={link.destination}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-body text-body-sm text-on-surface-muted hover:text-on-surface max-w-full"
                >
                  <span className="truncate">{link.destination}</span>
                  <Icon name="open_in_new" className="text-body-sm shrink-0" />
                </a>

                <span className="font-label text-label-sm text-on-surface-subtle">
                  Created on {link.createdAt}
                </span>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {link.status === 'expired' && link.expiresAt ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-error/25 bg-error-subtle/60 px-2.5 py-1 font-label text-label-sm text-on-error-subtle">
                      <Icon name="schedule" className="text-body-sm text-error" />
                      <span>Expired on {link.expiresAt}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-outline bg-surface-subtle px-2.5 py-1 font-label text-label-sm text-on-surface-muted">
                      <Icon name="schedule" className="text-body-sm" />
                      <span>{link.expiresAt ? `Expires ${link.expiresAt}` : 'Never expires'}</span>
                    </span>
                  )}

                  {link.status === 'limit_reached' && link.maxClicks ? (
                    <div className="inline-flex flex-col gap-1 rounded-lg border border-ink-orange/25 bg-tint-orange px-2.5 py-1">
                      <div className="inline-flex items-center gap-1.5 font-label text-label-sm text-ink-orange tabular-nums">
                        <Icon name="ads_click" className="text-body-sm" />
                        <span>
                          {link.clicks.toLocaleString()} / {link.maxClicks.toLocaleString()} clicks
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-surface/80 overflow-hidden">
                        <div className="h-full w-full rounded-full bg-ink-orange" />
                      </div>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-outline bg-surface-subtle px-2.5 py-1 font-label text-label-sm text-on-surface-muted">
                      <Icon name="ads_click" className="text-body-sm" />
                      <span>
                        {link.maxClicks
                          ? `${link.clicks.toLocaleString()} / ${link.maxClicks.toLocaleString()} clicks`
                          : 'Unlimited clicks'}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 shrink-0">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-24 h-24 rounded-lg border border-outline bg-surface p-2 flex items-center justify-center">
                  <QrCodeSvg value={link.shortUrl} className="w-full h-full" />
                </div>
                <button
                  type="button"
                  onClick={() => openQrModal(link)}
                  className="font-label text-label-sm text-accent hover:underline"
                >
                  View QR
                </button>
              </div>

              <div className="hidden sm:block h-20 border-l border-outline" />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Edit"
                  aria-label="Edit link"
                  onClick={() => openEditModal(link)}
                  className="w-9 h-9 rounded-lg border border-outline bg-surface hover:bg-surface-muted text-on-surface-muted hover:text-on-surface flex items-center justify-center transition-colors"
                >
                  <Icon name="edit" className="text-body-md" />
                </button>
                <button
                  type="button"
                  title="Delete"
                  aria-label="Delete link"
                  onClick={() => openDeleteModal(link)}
                  className="w-9 h-9 rounded-lg border border-outline bg-surface hover:bg-error-subtle hover:border-error/30 text-on-surface-muted hover:text-error flex items-center justify-center transition-colors"
                >
                  <Icon name="delete" className="text-body-md" />
                </button>
                <button
                  type="button"
                  onClick={() => copyText(`https://${link.shortUrl}`, link.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-outline px-3.5 py-2 font-label text-label-md transition-colors ${
                    isCopied
                      ? 'bg-tint-blue/40 text-ink-blue'
                      : 'bg-surface hover:bg-surface-muted text-on-surface'
                  }`}
                >
                  <Icon name={isCopied ? 'check' : 'content_copy'} className="text-body-md" />
                  <span>{isCopied ? 'Copied' : 'Copy link'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Status Alert Banners */}
          {link.status === 'limit_reached' && (
            <div
              role="alert"
              className="rounded-xl border border-ink-orange/25 bg-tint-orange px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <Icon name="warning" className="text-body-lg text-ink-orange shrink-0" />
                <span className="font-label text-label-md text-ink-orange">
                  This link reached its click limit. Visitors now see a 410 page. Edit the link to
                  raise the limit.
                </span>
              </div>
              <button
                type="button"
                onClick={() => openEditModal(link)}
                className="shrink-0 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-3.5 py-1.5 font-label text-label-md text-on-surface transition-colors"
              >
                Edit link
              </button>
            </div>
          )}

          {link.status === 'expired' && (
            <div
              role="alert"
              className="rounded-xl border border-error/25 bg-error-subtle px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <Icon name="error" className="text-body-lg text-error shrink-0" />
                <span className="font-label text-label-md text-on-error-subtle">
                  This link has expired. Visitors now see a 410 page. Edit the link to change its
                  expiration.
                </span>
              </div>
              <button
                type="button"
                onClick={() => openEditModal(link)}
                className="shrink-0 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-3.5 py-1.5 font-label text-label-md text-on-surface transition-colors"
              >
                Edit link
              </button>
            </div>
          )}

          {/* 4 Stat Cards */}
          <section
            aria-label="Link metrics"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <StatCard
              label="Total clicks"
              value={noClicks ? '0' : link.clicks.toLocaleString()}
              sublabel={noClicks ? 'No clicks yet' : 'Since creation'}
              borderColor="border-l-accent"
              icon="ads_click"
              iconBg="bg-tint-blue text-ink-blue"
            />
            <StatCard
              label="Clicks today"
              value={noClicks ? '0' : link.clicksToday.toLocaleString()}
              sublabel={noClicks ? 'No clicks yet' : link.clicksTodayDelta}
              sublabelClass={
                noClicks
                  ? 'text-on-surface-subtle'
                  : link.status === 'limit_reached'
                    ? 'text-ink-orange'
                    : link.status === 'expired'
                      ? 'text-on-surface-subtle'
                      : 'text-ink-green'
              }
              borderColor="border-l-accent-violet"
              icon="trending_up"
              iconBg="bg-tint-violet text-ink-violet"
            />
            <StatCard
              label="Last click"
              value={noClicks ? '--' : link.lastClickRelative}
              sublabel={noClicks ? 'No clicks yet' : link.lastClickFull}
              valueClass={noClicks ? 'text-on-surface-subtle' : 'text-on-surface'}
              borderColor="border-l-accent-cyan"
              icon="schedule"
              iconBg="bg-cyan-50 text-cyan-700"
            />
            <StatCard
              label="Top country"
              value={noClicks ? '--' : geoUnavailable ? 'Unknown' : link.topCountry}
              sublabel={
                noClicks
                  ? 'No clicks yet'
                  : geoUnavailable
                    ? 'Location unavailable'
                    : link.topCountryPct
              }
              valueClass={
                noClicks
                  ? 'text-on-surface-subtle'
                  : geoUnavailable
                    ? 'text-on-surface-muted'
                    : 'text-on-surface'
              }
              borderColor="border-l-success"
              icon="public"
              iconBg="bg-tint-green text-ink-green"
            />
          </section>

          {/* Chart Card */}
          <ClicksChart
            seriesMap={LINK_STATS_SERIES}
            period={period}
            onPeriodChange={setPeriod}
            subtitle="Number of clicks on this link"
            showUtcNote
            empty={noClicks}
            emptyAction={
              <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-tint-blue text-ink-blue flex items-center justify-center">
                  <Icon name="show_chart" className="text-headline-md" />
                </div>
                <div className="flex flex-col gap-1 max-w-[320px]">
                  <h3 className="font-title text-title-md text-on-surface">No clicks yet</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Share your short link to start collecting data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(`https://${link.shortUrl}`, link.id)}
                  className="inline-flex items-center gap-2 rounded-lg lp-gradient-btn text-on-primary px-4 py-2 font-label text-label-md mt-1"
                >
                  <Icon name="content_copy" className="text-body-md" />
                  <span>Copy link</span>
                </button>
              </div>
            }
          />

          {/* 3 Breakdown Cards */}
          <section aria-label="Traffic breakdowns" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Browsers */}
            <div className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
                  <Icon name="web" className="text-body-lg" />
                </div>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-on-surface">Browsers</h2>
                  <span className="font-label text-label-sm text-on-surface-subtle">
                    From the user agent
                  </span>
                </div>
              </div>
              {noClicks ? (
                <div className="py-8 text-center">
                  <span className="font-body text-body-sm text-on-surface-subtle">No data yet</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {browsers.map((row) => (
                    <div key={row.name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-body-sm">
                        <span className="font-label text-label-md text-on-surface">{row.name}</span>
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {row.count.toLocaleString()}{' '}
                          <span className="text-on-surface-subtle">({row.pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full lp-gradient-bg"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Operating Systems */}
            <div className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-tint-violet text-ink-violet flex items-center justify-center shrink-0">
                  <Icon name="monitor" className="text-body-lg" />
                </div>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-on-surface">Operating systems</h2>
                  <span className="font-label text-label-sm text-on-surface-subtle">
                    From the user agent
                  </span>
                </div>
              </div>
              {noClicks ? (
                <div className="py-8 text-center">
                  <span className="font-body text-body-sm text-on-surface-subtle">No data yet</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {osList.map((row) => (
                    <div key={row.name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-body-sm">
                        <span className="font-label text-label-md text-on-surface">{row.name}</span>
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {row.count.toLocaleString()}{' '}
                          <span className="text-on-surface-subtle">({row.pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full lp-gradient-bg"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Countries */}
            <div className="bg-surface rounded-xl border border-outline p-6 lp-card-shadow flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-tint-green text-ink-green flex items-center justify-center shrink-0">
                  <Icon name="public" className="text-body-lg" />
                </div>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-on-surface">Countries</h2>
                  <span className="font-label text-label-sm text-on-surface-subtle">
                    From the IP address
                  </span>
                </div>
              </div>

              {noClicks ? (
                <div className="py-8 text-center">
                  <span className="font-body text-body-sm text-on-surface-subtle">No data yet</span>
                </div>
              ) : geoUnavailable ? (
                <div className="flex flex-col gap-4">
                  <div
                    role="status"
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 flex items-center gap-2"
                  >
                    <Icon name="info" className="text-body-md text-amber-700 shrink-0" />
                    <span className="font-label text-label-sm text-amber-900">
                      Location data is temporarily unavailable.
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between gap-2 text-body-sm">
                      <span className="inline-flex items-center gap-2 font-label text-label-md text-on-surface-muted">
                        <span className="w-5 h-5 rounded-full bg-surface-muted border border-outline text-[10px] font-mono text-on-surface-muted flex items-center justify-center">
                          ?
                        </span>
                        <span>Unknown</span>
                      </span>
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {link.clicks.toLocaleString()}{' '}
                        <span className="text-on-surface-subtle">(100%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                      <div className="h-full rounded-full bg-on-surface-subtle/35 w-full" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {countries.map((row) => (
                    <div key={row.name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-body-sm">
                        <span className="inline-flex items-center gap-2 font-label text-label-md text-on-surface">
                          <span className="w-5 h-5 rounded-full bg-surface-muted border border-outline text-[10px] font-mono text-on-surface-muted flex items-center justify-center">
                            {row.code}
                          </span>
                          <span>{row.name}</span>
                        </span>
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {row.count.toLocaleString()}{' '}
                          <span className="text-on-surface-subtle">({row.pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full lp-gradient-bg"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Recent Clicks Card */}
          <section
            aria-label="Recent clicks"
            className="bg-surface rounded-xl border border-outline lp-card-shadow overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-outline flex flex-col gap-0.5">
              <h2 className="font-headline text-headline-sm text-on-surface">Recent clicks</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                The last 5 visits to this link
              </p>
            </div>

            {noClicks ? (
              <div className="py-10 text-center">
                <span className="font-body text-body-sm text-on-surface-subtle">No data yet</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[560px]">
                  <div className="grid grid-cols-[1.2fr_1fr_1fr_1fr] items-center gap-4 px-6 py-3 border-b border-outline bg-surface-subtle/60">
                    <span className="font-label text-label-sm text-on-surface-subtle">
                      Date and time
                    </span>
                    <span className="font-label text-label-sm text-on-surface-subtle">Country</span>
                    <span className="font-label text-label-sm text-on-surface-subtle">Browser</span>
                    <span className="font-label text-label-sm text-on-surface-subtle">
                      Operating system
                    </span>
                  </div>
                  <div className="divide-y divide-outline">
                    {recentClicks.map((click, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[1.2fr_1fr_1fr_1fr] items-center gap-4 px-6 py-3.5 text-body-sm"
                      >
                        <span className="font-body text-on-surface tabular-nums">{click.time}</span>
                        <span
                          className={`font-body ${
                            geoUnavailable ? 'text-on-surface-subtle' : 'text-on-surface'
                          }`}
                        >
                          {geoUnavailable ? 'Unknown' : click.country}
                        </span>
                        <span className="font-body text-on-surface-muted">{click.browser}</span>
                        <span className="font-body text-on-surface-muted">{click.os}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}

    </AppLayout>
  );
}
