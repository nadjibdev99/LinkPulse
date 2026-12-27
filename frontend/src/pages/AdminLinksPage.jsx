import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminActionModal } from '../components/AdminActionModal';
import { AdminLayout } from '../components/AdminLayout';
import { Icon } from '../components/Icon';
import { getAdminLinks } from '../data/mockAdmin';

const STATUS_LABELS = {
  active: 'Active',
  limit_reached: 'Limit reached',
  expired: 'Expired',
  disabled: 'Disabled',
};

function LinkStatus({ status }) {
  const styles = {
    active: 'bg-success-subtle text-ink-green',
    limit_reached: 'bg-tint-orange text-ink-orange',
    expired: 'bg-error-subtle text-error',
    disabled: 'bg-surface-muted text-on-surface-subtle',
  };
  return (
    <div className="flex flex-col items-start gap-0.5">
      <span className={`rounded-full px-2 py-1 font-label text-[11px] ${styles[status]}`}>{STATUS_LABELS[status]}</span>
      {status === 'disabled' && <span className="text-[10px] text-on-surface-subtle">Disabled by admin</span>}
    </div>
  );
}

export function AdminLinksPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [links, setLinks] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [menuId, setMenuId] = useState(null);
  const [action, setAction] = useState(null);
  const [toast, setToast] = useState('');
  const perPage = 8;

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const next = await getAdminLinks(searchParams.get('state'));
        if (!ignore) {
          setLinks(next);
          setStatus(next.length ? 'ready' : 'empty');
        }
      } catch {
        if (!ignore) setStatus('error');
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [searchParams]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredLinks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    let next = links.filter((link) => {
      const matchesQuery = !normalized ||
        link.shortUrl.toLowerCase().includes(normalized) ||
        link.destination.toLowerCase().includes(normalized) ||
        link.ownerEmail.toLowerCase().includes(normalized);
      const matchesStatus = statusFilter === 'all' || link.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
    if (sort === 'oldest') next = [...next].reverse();
    if (sort === 'clicks') next = [...next].sort((a, b) => b.clicks - a.clicks);
    return next;
  }, [links, query, statusFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredLinks.length / perPage));
  const safePage = Math.min(page, pageCount);
  const visibleLinks = filteredLinks.slice((safePage - 1) * perPage, safePage * perPage);

  const retry = async () => {
    setStatus('loading');
    try {
      const next = await getAdminLinks(searchParams.get('state') === 'error' ? null : searchParams.get('state'));
      setLinks(next);
      setStatus(next.length ? 'ready' : 'empty');
    } catch {
      setStatus('error');
    }
  };

  const openAction = (mode, link) => {
    setMenuId(null);
    setAction({ mode, link });
  };

  const confirmAction = async () => {
    if (!action) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (action.mode === 'delete') {
      setLinks((current) => current.filter((link) => link.id !== action.link.id));
      setToast('Link deleted permanently');
    } else if (action.mode === 'disable') {
      setLinks((current) => current.map((link) => link.id === action.link.id ? { ...link, status: 'disabled' } : link));
      setToast('Link disabled');
    } else {
      setLinks((current) => current.map((link) => link.id === action.link.id ? { ...link, status: 'active' } : link));
      setToast('Link enabled');
    }
    setAction(null);
  };

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('all');
  };

  const paginationItems = [];
  for (let index = 1; index <= Math.min(pageCount, 25); index += 1) paginationItems.push(index);

  return (
    <AdminLayout>
      {status === 'loading' && (
        <div role="status" className="rounded-xl border border-accent/20 bg-accent-subtle px-4 py-3 flex items-center gap-2 text-[13px] text-ink-blue">
          <span className="material-symbols-outlined lp-spinner text-body-md">refresh</span>
          The server is waking up. This can take up to 30 seconds, please wait...
        </div>
      )}

      <header className="rounded-xl border border-outline bg-surface px-5 py-5 flex flex-col gap-1 lp-card-shadow">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-outline bg-tint-violet px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-ink-violet"><Icon name="shield" className="text-[13px]" />Admin</span>
        <h1 className="font-headline text-headline-md mt-1">All links</h1>
        <p className="font-body text-body-sm text-on-surface-muted">Every short link created on the platform.</p>
      </header>

      <section className="rounded-xl border border-outline bg-surface p-3 lp-card-shadow flex flex-col sm:flex-row gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search links</span>
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-subtle" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by short link, destination or owner email..." className="h-10 w-full rounded-lg border border-outline bg-surface-muted/60 pl-9 pr-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none" />
        </label>
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-outline bg-surface px-3 text-label-md text-on-surface">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="limit_reached">Limit reached</option>
          <option value="expired">Expired</option>
          <option value="disabled">Disabled</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-10 rounded-lg border border-outline bg-surface px-3 text-label-md text-on-surface">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="clicks">Most clicks</option>
        </select>
      </section>

      {status === 'error' ? (
        <section role="alert" className="min-h-[420px] rounded-xl border border-error/25 bg-error-subtle flex flex-col items-center justify-center text-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center"><Icon name="warning" className="text-headline-md" /></div>
          <div><h2 className="font-headline text-headline-sm text-on-error-subtle">Something went wrong</h2><p className="font-body text-body-sm text-on-surface-muted">We could not load the links.</p></div>
          <button type="button" onClick={retry} className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2.5 font-label text-label-md"><Icon name="refresh" className="text-body-md mr-1" />Retry</button>
        </section>
      ) : status === 'loading' ? (
        <section className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-hidden">
          <div className="h-11 border-b border-outline bg-surface-subtle" />
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-[68px] border-b border-outline px-5 py-4"><div className="h-4 w-2/3 rounded bg-surface-muted lp-skeleton" /></div>)}
        </section>
      ) : status === 'empty' || filteredLinks.length === 0 ? (
        <section className="min-h-[420px] rounded-xl border border-outline bg-surface lp-card-shadow flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-tint-blue text-accent flex items-center justify-center"><Icon name={query || statusFilter !== 'all' ? 'search_off' : 'link'} className="text-body-lg" /></div>
          <div><h2 className="font-headline text-headline-sm">{query || statusFilter !== 'all' ? 'No links found' : 'No links yet'}</h2><p className="font-body text-body-sm text-on-surface-muted">{query || statusFilter !== 'all' ? 'Try a different search or status filter.' : 'No short links have been created.'}</p></div>
          {(query || statusFilter !== 'all') && <button type="button" onClick={resetFilters} className="rounded-lg border border-outline px-4 py-2 font-label text-label-md">Clear filters</button>}
        </section>
      ) : (
        <section className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-visible">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="h-11 border-b border-outline bg-surface-subtle text-left">
                  <th className="w-[24%] px-5 font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Short link</th>
                  <th className="w-[16%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Owner</th>
                  <th className="w-[11%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Status</th>
                  <th className="w-[8%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Clicks</th>
                  <th className="w-[13%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Created</th>
                  <th className="w-[28%] px-5" />
                </tr>
              </thead>
              <tbody>
                {visibleLinks.map((link) => (
                  <tr key={link.id} className="h-[68px] border-b border-outline last:border-b-0">
                    <td className="px-5 min-w-0"><div className="flex items-center gap-2"><span className="w-7 h-7 rounded-lg bg-surface-muted text-on-surface-muted flex items-center justify-center shrink-0"><Icon name="link" className="text-[14px]" /></span><div className="min-w-0"><span className="font-mono text-mono-sm block truncate">{link.shortUrl}</span><span className="text-[10px] text-on-surface-subtle block truncate">{link.destination}</span></div></div></td>
                    <td><div className="flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-tint-blue text-ink-blue flex items-center justify-center text-[10px] shrink-0">{link.ownerInitial}</span><span className="text-[11px] text-on-surface-muted truncate max-w-[150px]">{link.ownerEmail}</span></div></td>
                    <td><LinkStatus status={link.status} /></td>
                    <td className="font-mono text-mono-sm tabular-nums">{link.clicks.toLocaleString()}</td>
                    <td className="text-[11px] text-on-surface-muted">{link.createdAt}</td>
                    <td className="px-5"><div className="flex items-center justify-end gap-2 relative">
                      {link.status === 'disabled' ? (
                        <button type="button" onClick={() => openAction('enable', link)} className="h-8 rounded-full border border-success/30 bg-success-subtle px-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-green"><Icon name="check" className="text-[14px]" />Enable</button>
                      ) : (
                        <button type="button" onClick={() => openAction('disable', link)} className="h-8 rounded-full border border-error/20 bg-error-subtle px-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-error"><Icon name="block" className="text-[14px]" />Disable</button>
                      )}
                      <button type="button" onClick={() => setMenuId(menuId === link.id ? null : link.id)} aria-label={`Actions for ${link.shortUrl}`} className="w-8 h-8 rounded-full border border-outline text-on-surface-muted hover:bg-surface-muted flex items-center justify-center"><Icon name="more_horiz" className="text-body-md" /></button>
                      {menuId === link.id && (
                        <div className="absolute right-0 top-9 z-50 w-40 rounded-lg border border-outline bg-surface lp-menu-shadow py-1">
                          <button type="button" onClick={() => setToast(`Viewing ${link.shortUrl}`)} className="w-full h-9 px-3 flex items-center gap-2 text-[12px] text-on-surface hover:bg-surface-muted"><Icon name="bar_chart" className="text-[16px]" />View statistics</button>
                          <button type="button" onClick={() => openAction('delete', link)} className="w-full h-9 px-3 flex items-center gap-2 text-[12px] text-error hover:bg-error-subtle"><Icon name="delete" className="text-[16px]" />Delete</button>
                        </div>
                      )}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-outline">
            {visibleLinks.map((link) => (
              <div key={link.id} className="p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="font-mono text-mono-sm block truncate">{link.shortUrl}</span><span className="text-[11px] text-on-surface-subtle block truncate">{link.destination}</span></div><LinkStatus status={link.status} /></div>
                <div className="flex items-center justify-between text-[12px] text-on-surface-muted"><span>{link.ownerEmail}</span><span className="font-mono tabular-nums">{link.clicks.toLocaleString()} clicks</span></div>
                <div className="flex justify-end">
                  {link.status === 'disabled' ? <button type="button" onClick={() => openAction('enable', link)} className="h-8 rounded-full border border-success/30 bg-success-subtle px-3 text-[11px] text-ink-green">Enable</button> : <button type="button" onClick={() => openAction('disable', link)} className="h-8 rounded-full border border-error/20 bg-error-subtle px-3 text-[11px] text-error">Disable</button>}
                </div>
              </div>
            ))}
          </div>

          <div className="min-h-[58px] px-5 border-t border-outline flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-on-surface-muted">Showing {((safePage - 1) * perPage) + 1}-{Math.min(safePage * perPage, filteredLinks.length)} of {filteredLinks.length} links</span>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button type="button" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className="h-8 px-2 rounded-lg text-[11px] text-on-surface-muted disabled:opacity-40">Previous</button>
              {paginationItems.slice(Math.max(0, safePage - 3), Math.max(5, safePage + 2)).map((index) => <button type="button" key={index} onClick={() => setPage(index)} aria-current={index === safePage ? 'page' : undefined} className={`w-8 h-8 rounded-lg text-[11px] ${index === safePage ? 'lp-gradient-bg text-white' : 'text-on-surface-muted hover:bg-surface-muted'}`}>{index}</button>)}
              <button type="button" disabled={safePage === pageCount} onClick={() => setPage(safePage + 1)} className="h-8 px-2 rounded-lg text-[11px] text-on-surface-muted disabled:opacity-40">Next</button>
            </nav>
          </div>
        </section>
      )}

      <AdminActionModal open={Boolean(action)} mode={action?.mode} link={action?.link} onClose={() => setAction(null)} onConfirm={confirmAction} />
      {toast && <div role="status" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[110] rounded-lg bg-dark-navy text-white px-4 py-2.5 font-label text-label-md lp-menu-shadow inline-flex items-center gap-2"><Icon name={toast.includes('deleted') ? 'delete' : 'check'} className="text-body-sm" />{toast}</div>}
    </AdminLayout>
  );
}
