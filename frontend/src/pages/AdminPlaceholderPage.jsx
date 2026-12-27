import { useLocation } from 'react-router-dom';
import { AdminLayout } from '../components/AdminLayout';

export function AdminPlaceholderPage() {
  const { pathname } = useLocation();
  const title = pathname.endsWith('/users') ? 'Users' : 'All links';
  return (
    <AdminLayout>
      <section className="min-h-[520px] rounded-xl border border-outline bg-surface lp-card-shadow flex items-center justify-center">
        <h1 className="font-headline text-headline-md text-on-surface">{title}</h1>
      </section>
    </AdminLayout>
  );
}
