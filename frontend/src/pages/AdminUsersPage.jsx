import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../components/AdminLayout';
import { Icon } from '../components/Icon';
import { getAdminUsers } from '../data/mockAdmin';

export function AdminUsersPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [page, setPage] = useState(1);
  const perPage = 8;

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const next = await getAdminUsers(searchParams.get('state'));
        if (!ignore) {
          setUsers(next);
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

  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery = !normalized ||
        user.name.toLowerCase().includes(normalized) ||
        user.email.toLowerCase().includes(normalized);
      const matchesRole = role === 'all' || user.role === role;
      return matchesQuery && matchesRole;
    });
  }, [users, query, role]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / perPage));
  const safePage = Math.min(page, pageCount);
  const visibleUsers = filteredUsers.slice((safePage - 1) * perPage, safePage * perPage);

  const retry = async () => {
    setStatus('loading');
    try {
      const next = await getAdminUsers(searchParams.get('state') === 'error' ? null : searchParams.get('state'));
      setUsers(next);
      setStatus(next.length ? 'ready' : 'empty');
    } catch {
      setStatus('error');
    }
  };

  const clearFilters = () => {
    setQuery('');
    setRole('all');
    setPage(1);
  };

  const paginationItems = [];
  for (let index = 1; index <= pageCount; index += 1) paginationItems.push(index);

  return (
    <AdminLayout>
      <header className="rounded-xl border border-outline bg-surface px-5 py-5 flex flex-col gap-1 lp-card-shadow">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-outline bg-tint-violet px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-ink-violet">
          <Icon name="shield" className="text-[13px]" />Admin
        </span>
        <h1 className="font-headline text-headline-md mt-1">Users</h1>
        <p className="font-body text-body-sm text-on-surface-muted">Accounts registered on the platform.</p>
      </header>

      {status === 'loading' && (
        <div role="status" className="rounded-xl border border-accent/20 bg-accent-subtle px-4 py-3 flex items-center gap-2 text-[13px] text-ink-blue">
          <span className="material-symbols-outlined lp-spinner text-body-md">refresh</span>
          Server is waking up. This can take up to 30 seconds.
        </div>
      )}

      {status !== 'error' && status !== 'empty' && (
        <section className="rounded-xl border border-outline bg-surface p-3 lp-card-shadow flex flex-col sm:flex-row gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search users</span>
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-subtle" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder="Search by name or email..."
              className="h-10 w-full rounded-lg border border-outline bg-surface-muted/60 pl-9 pr-3 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:bg-surface focus:border-accent focus:outline-none"
            />
          </label>
          <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-outline bg-surface px-3 text-label-md text-on-surface">
            <option value="all">All roles</option>
            <option value="Admin">Admin</option>
            <option value="User">User</option>
          </select>
        </section>
      )}

      {status === 'error' ? (
        <section role="alert" className="min-h-[420px] rounded-xl border border-error/25 bg-error-subtle flex flex-col items-center justify-center text-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface border border-error/25 text-error flex items-center justify-center"><Icon name="warning" className="text-headline-md" /></div>
          <div><h2 className="font-headline text-headline-sm text-on-error-subtle">Something went wrong</h2><p className="font-body text-body-sm text-on-surface-muted">We could not load the users list.</p></div>
          <button type="button" onClick={retry} className="lp-gradient-btn text-on-primary rounded-lg px-5 py-2.5 font-label text-label-md"><Icon name="refresh" className="text-body-md mr-1" />Retry</button>
        </section>
      ) : status === 'loading' ? (
        <section className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-hidden">
          <div className="h-11 border-b border-outline bg-surface-subtle" />
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="h-[68px] border-b border-outline last:border-b-0 px-5 py-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-surface-muted lp-skeleton" />
              <div className="h-4 w-48 rounded bg-surface-muted lp-skeleton" />
            </div>
          ))}
        </section>
      ) : status === 'empty' ? (
        <section className="min-h-[420px] rounded-xl border border-outline bg-surface lp-card-shadow flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-tint-violet text-ink-violet flex items-center justify-center"><Icon name="person" className="text-body-lg" /></div>
          <div><h2 className="font-headline text-headline-sm">No users yet</h2><p className="font-body text-body-sm text-on-surface-muted">Registered accounts will appear here once people sign up for LinkPulse.</p></div>
        </section>
      ) : filteredUsers.length === 0 ? (
        <section className="min-h-[420px] rounded-xl border border-outline bg-surface lp-card-shadow flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-tint-blue text-accent flex items-center justify-center"><Icon name="person_search" className="text-body-lg" /></div>
          <div><h2 className="font-headline text-headline-sm">No users found</h2><p className="font-body text-body-sm text-on-surface-muted">No accounts match your current search or role filter.</p></div>
          <button type="button" onClick={clearFilters} className="rounded-lg border border-outline px-4 py-2 font-label text-label-md text-on-surface">Clear filters</button>
        </section>
      ) : (
        <section className="rounded-xl border border-outline bg-surface lp-card-shadow overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="h-11 border-b border-outline bg-surface-subtle text-left">
                  <th className="w-[30%] px-5 font-label text-[11px] uppercase tracking-wider text-on-surface-muted">User</th>
                  <th className="w-[18%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Role</th>
                  <th className="w-[12%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Links</th>
                  <th className="w-[18%] font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Total clicks</th>
                  <th className="px-5 font-label text-[11px] uppercase tracking-wider text-on-surface-muted">Joined</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr key={user.id} className="h-[68px] border-b border-outline last:border-b-0">
                    <td className="px-5">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full text-white flex items-center justify-center font-label text-[10px] shrink-0" style={{ backgroundColor: user.color }}>{user.initials}</span>
                        <div className="min-w-0"><span className="font-label text-[12px] font-semibold block truncate">{user.name}</span><span className="text-[11px] text-on-surface-subtle block truncate">{user.email}</span></div>
                      </div>
                    </td>
                    <td>
                      {user.role === 'Admin' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-tint-violet px-2 py-1 text-[11px] text-ink-violet"><Icon name="shield" className="text-[12px]" />Admin</span>
                      ) : <span className="inline-flex rounded-full bg-surface-muted px-2 py-1 text-[11px] text-on-surface-muted">User</span>}
                    </td>
                    <td className="font-mono text-mono-sm tabular-nums">{user.links}</td>
                    <td className="font-mono text-mono-sm tabular-nums">{user.clicks.toLocaleString()}</td>
                    <td className="px-5 text-[11px] text-on-surface-muted whitespace-nowrap">{user.joined}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-outline">
            {visibleUsers.map((user) => (
              <div key={user.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full text-white flex items-center justify-center font-label text-[10px] shrink-0" style={{ backgroundColor: user.color }}>{user.initials}</span>
                  <div className="min-w-0"><span className="font-label text-[12px] block truncate">{user.name}</span><span className="text-[11px] text-on-surface-subtle block truncate">{user.email}</span></div>
                </div>
                <span className="text-[11px] text-on-surface-muted whitespace-nowrap">{user.links} links</span>
              </div>
            ))}
          </div>

          <div className="min-h-[58px] px-5 border-t border-outline flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-on-surface-muted">Showing {((safePage - 1) * perPage) + 1}-{Math.min(safePage * perPage, filteredUsers.length)} of {filteredUsers.length} users</span>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button type="button" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} className="h-8 px-2 rounded-lg text-[11px] text-on-surface-muted disabled:opacity-40">Previous</button>
              {paginationItems.slice(Math.max(0, safePage - 3), Math.max(5, safePage + 2)).map((index) => (
                <button type="button" key={index} onClick={() => setPage(index)} aria-current={index === safePage ? 'page' : undefined} className={`w-8 h-8 rounded-lg text-[11px] ${index === safePage ? 'lp-gradient-bg text-white' : 'text-on-surface-muted hover:bg-surface-muted'}`}>{index}</button>
              ))}
              <button type="button" disabled={safePage === pageCount} onClick={() => setPage(safePage + 1)} className="h-8 px-2 rounded-lg text-[11px] text-on-surface-muted disabled:opacity-40">Next</button>
            </nav>
          </div>
        </section>
      )}
    </AdminLayout>
  );
}
