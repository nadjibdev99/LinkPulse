import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState';
import { AppLayout } from '../components/AppLayout';
import { ColdStartBanner } from '../components/ColdStartBanner';
import { Icon } from '../components/Icon';
import { StatusBadge } from '../components/StatusBadge';
import { useLinks } from '../context/LinksContext';

const PAGE_SIZE = 8;

export function MyLinksPage() {
  const {
    links,
    copiedId,
    copyText,
    openCreateModal,
    openEditModal,
    openDeleteModal,
    openQrModal,
    status,
    reload,
  } = useLinks();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const isColdStart = status === 'coldStart';
  const isLoading = status === 'loading' || isColdStart;

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = links.filter((l) => {
      const matchesQuery =
        !q ||
        l.shortUrl.toLowerCase().includes(q) ||
        l.destination.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
      return matchesQuery && matchesStatus;
    });

    if (sortBy === 'oldest') {
      result = [...result].reverse();
    } else if (sortBy === 'most_clicks') {
      result = [...result].sort((a, b) => b.clicks - a.clicks);
    } else if (sortBy === 'fewest_clicks') {
      result = [...result].sort((a, b) => a.clicks - b.clicks);
    }
    return result;
  }, [links, query, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredLinks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredLinks.slice(startIdx, startIdx + PAGE_SIZE);

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setPage(1);
  };

  const renderExpiration = (link) => {
    if (link.maxClicks) {
      const pct = Math.min(100, Math.round((link.clicks / link.maxClicks) * 100));
      const isReached = link.status === 'limit_reached' || link.clicks >= link.maxClicks;
      return (
        <div className="flex flex-col gap-1.5">
          <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {link.clicks.toLocaleString()} / {link.maxClicks.toLocaleString()} clicks
          </span>
          <div className="w-32 h-1.5 rounded-full bg-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-full ${isReached ? 'bg-ink-orange' : 'lp-gradient-bg'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      );
    }
    if (link.status === 'expired' && link.expiresAt) {
      return (
        <span className="font-body text-body-sm text-on-surface-muted">
          Expired {link.expiresAt}
        </span>
      );
    }
    if (link.expiresAt) {
      return (
        <span className="font-body text-body-sm text-on-surface-muted">
          Expires {link.expiresAt}
        </span>
      );
    }
    return <span className="font-body text-body-sm text-on-surface-muted">Never expires</span>;
  };

  return (
    <AppLayout>
      {isColdStart && <ColdStartBanner />}

      {/* Simple White Header */}
      <header className="bg-surface rounded-xl border border-outline px-5 sm:px-6 py-5 lp-card-shadow flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-headline text-headline-md text-on-surface">My Links</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Manage all your short links.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="shrink-0 inline-flex items-center gap-2 rounded-lg lp-gradient-btn text-on-primary px-4 py-2.5 font-label text-label-lg"
        >
          <Icon name="add" className="text-body-md" />
          <span> Create link</span>
        </button>
      </header>

      {/* Toolbar */}
      {status !== 'empty' &&
        (isLoading ? (
          <section
            aria-label="Loading toolbar"
            className="bg-surface rounded-xl border border-outline p-4 lp-card-shadow flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="h-10 flex-1 rounded-lg bg-surface-muted lp-skeleton" />
            <div className="h-10 w-full sm:w-36 rounded-lg bg-surface-muted lp-skeleton shrink-0" />
            <div className="h-10 w-full sm:w-36 rounded-lg bg-surface-muted lp-skeleton shrink-0" />
          </section>
        ) : (
          <section
            aria-label="Filter and sort links"
            className="bg-surface rounded-xl border border-outline p-4 lp-card-shadow flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="relative flex-1 min-w-0">
              <Icon
                name="search"
                className="text-body-lg text-on-surface-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by short link or destination..."
                aria-label="Search by short link or destination"
                className="w-full rounded-lg border border-outline bg-surface-subtle pl-10 pr-4 py-2 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-outline bg-surface pl-3.5 pr-9 py-2 font-label text-label-md text-on-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="limit_reached">Limit reached</option>
            </select>

            <select
              aria-label="Sort links"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-outline bg-surface pl-3.5 pr-9 py-2 font-label text-label-md text-on-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="most_clicks">Most clicks</option>
              <option value="fewest_clicks">Fewest clicks</option>
            </select>
          </section>
        ))}

      {/* Body States */}
      <AsyncState
        status={status}
        data={filteredLinks}
        error={
        <section
          role="alert"
          className="rounded-xl border border-error/25 bg-error-subtle px-6 py-16 flex flex-col items-center justify-center text-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center">
            <Icon name="warning" className="text-headline-md" />
          </div>
          <div className="flex flex-col gap-1 max-w-[380px]">
            <h2 className="font-headline text-headline-sm text-on-error-subtle">
              Could not load your links
            </h2>
            <p className="font-body text-body-sm text-on-error-subtle/90">
              Something went wrong while fetching your short links. Please check your connection and
              try again.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-lg border border-outline bg-surface hover:bg-surface-muted px-4 py-2 font-label text-label-md text-on-surface transition-colors"
          >
            <Icon name="refresh" className="text-body-md" />
            <span>Try again</span>
          </button>
        </section>
        }
        empty={
        <section className="bg-surface rounded-xl border border-outline px-6 py-20 lp-card-shadow flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-tint-blue text-ink-blue flex items-center justify-center">
            <Icon name="link" className="text-headline-lg" />
          </div>
          <div className="flex flex-col gap-1 max-w-[360px]">
            <h2 className="font-headline text-headline-sm text-on-surface">No links yet</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Create your first short link to start tracking clicks.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2.5 font-label text-label-lg inline-flex items-center gap-2"
          >
            <Icon name="add" className="text-body-md" />
            <span>Create first link</span>
          </button>
        </section>
        }
        loading={
        <section
          aria-label="Loading links"
          className="bg-surface rounded-xl border border-outline lp-card-shadow overflow-hidden"
        >
          <div className="grid grid-cols-[minmax(0,2.2fr)_140px_190px_110px_52px] items-center gap-4 px-6 py-3.5 border-b border-outline bg-surface-subtle/60">
            <div className="h-3.5 w-20 rounded bg-surface-muted lp-skeleton" />
            <div className="h-3.5 w-14 rounded bg-surface-muted lp-skeleton" />
            <div className="h-3.5 w-20 rounded bg-surface-muted lp-skeleton" />
            <div className="h-3.5 w-12 rounded bg-surface-muted lp-skeleton ml-auto" />
            <span />
          </div>
          <div className="divide-y divide-outline">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div
                key={i}
                className="grid grid-cols-[minmax(0,2.2fr)_140px_190px_110px_52px] items-center gap-4 px-6 py-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-surface-muted lp-skeleton shrink-0" />
                  <div className="flex flex-col gap-2 flex-1">
                    <div className="h-4 w-36 rounded bg-surface-muted lp-skeleton" />
                    <div className="h-3 w-64 rounded bg-surface-muted lp-skeleton" />
                  </div>
                </div>
                <div className="h-5 w-16 rounded-full bg-surface-muted lp-skeleton" />
                <div className="h-4 w-28 rounded bg-surface-muted lp-skeleton" />
                <div className="h-4 w-12 rounded bg-surface-muted lp-skeleton ml-auto" />
                <div className="w-8 h-8 rounded-lg bg-surface-muted lp-skeleton ml-auto" />
              </div>
            ))}
          </div>
        </section>
        }
      >
        {(visibleLinks) =>
          visibleLinks.length === 0 ? (
        <section className="bg-surface rounded-xl border border-outline px-6 py-20 lp-card-shadow flex flex-col items-center justify-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-surface-muted text-on-surface-muted flex items-center justify-center">
            <Icon name="search" className="text-headline-md" />
          </div>
          <div className="flex flex-col gap-1 max-w-[360px]">
            <h2 className="font-headline text-headline-sm text-on-surface">No links found</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Try another search or clear the filters.
            </p>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-outline bg-surface hover:bg-surface-muted text-on-surface px-4 py-2 font-label text-label-md transition-colors"
          >
            Clear filters
          </button>
        </section>
          ) : (
        <>
          {/* Links Table Card */}
          <section
            aria-label="Short links list"
            className="bg-surface rounded-xl border border-outline lp-card-shadow"
          >
            <div className="overflow-x-auto lg:overflow-visible">
              <div className="min-w-[720px] lg:min-w-0">
                {/* Table Header */}
                <div className="grid grid-cols-[minmax(0,2.2fr)_140px_190px_110px_52px] items-center gap-4 px-6 py-3.5 border-b border-outline bg-surface-subtle/60 rounded-t-xl">
                  <span className="font-label text-label-sm text-on-surface-subtle">Short link</span>
                  <span className="font-label text-label-sm text-on-surface-subtle">Status</span>
                  <span className="font-label text-label-sm text-on-surface-subtle">Expiration</span>
                  <span className="font-label text-label-sm text-on-surface-subtle text-right">
                    Clicks
                  </span>
                  <span className="sr-only">Actions</span>
                </div>

                {/* Rows */}
                <div className="divide-y divide-outline">
                  {pageItems.map((link, idx) => {
                    const isCopied = copiedId === link.id;
                    const menuOpen = menuOpenId === link.id;
                    const isLast = idx === pageItems.length - 1;
                    return (
                      <div
                        key={link.id}
                        className={`grid grid-cols-[minmax(0,2.2fr)_140px_190px_110px_52px] items-center gap-4 px-6 py-4 transition-colors ${
                          menuOpen ? 'bg-surface-subtle/70' : 'hover:bg-surface-subtle/70'
                        } ${isLast ? 'rounded-b-xl' : ''}`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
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

                        <div>
                          <StatusBadge status={link.status} />
                        </div>

                        <div>{renderExpiration(link)}</div>

                        <div className="text-right">
                          <span className="font-title text-title-md text-on-surface tabular-nums">
                            {link.clicks.toLocaleString()}
                          </span>
                        </div>

                        <div className="relative flex justify-end">
                          <button
                            type="button"
                            aria-expanded={menuOpen}
                            aria-label="More actions"
                            onClick={() => setMenuOpenId(menuOpen ? null : link.id)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                              menuOpen
                                ? 'bg-surface-muted text-on-surface'
                                : 'hover:bg-surface-muted text-on-surface-muted hover:text-on-surface'
                            }`}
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
                                  <Icon
                                    name="bar_chart"
                                    className="text-body-md text-on-surface-muted"
                                  />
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
                                  <Icon
                                    name="qr_code"
                                    className="text-body-md text-on-surface-muted"
                                  />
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
                                  <Icon
                                    name="edit"
                                    className="text-body-md text-on-surface-muted"
                                  />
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
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Pagination */}
          <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-between gap-4 px-1"
          >
            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Showing {startIdx + 1}-{Math.min(startIdx + PAGE_SIZE, filteredLinks.length)} of{' '}
              {filteredLinks.length} links
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-outline bg-surface hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed px-3 py-1.5 font-label text-label-md text-on-surface"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={safePage === n ? 'page' : undefined}
                  className={`w-8 h-8 rounded-lg font-label text-label-md flex items-center justify-center ${
                    safePage === n
                      ? 'lp-gradient-bg text-on-primary'
                      : 'border border-outline bg-surface hover:bg-surface-muted text-on-surface-muted'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-outline bg-surface hover:bg-surface-muted disabled:opacity-60 disabled:cursor-not-allowed px-3 py-1.5 font-label text-label-md text-on-surface"
              >
                Next
              </button>
            </div>
          </nav>
        </>
          )
        }
      </AsyncState>

    </AppLayout>
  );
}
