import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const r = await requireAdmin();
  if (!r.ok) {
    if (r.reason === 'unauthenticated') redirect('/login?next=/admin');
    redirect('/');
  }
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-baseline gap-4 mb-6 pb-4 border-b border-ink/10">
        <h1 className="font-display font-bold text-3xl">Admin</h1>
        <nav className="flex flex-wrap gap-1 text-sm">
          <NavLink href="/admin">Dashboard</NavLink>
          <NavLink href="/admin/packs">Packs</NavLink>
          <NavLink href="/admin/plans">Plans</NavLink>
          <NavLink href="/admin/analytics">Analytics</NavLink>
        </nav>
      </div>
      {children}
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="px-3 py-1.5 rounded-lg hover:bg-ink/5 text-mute hover:text-ink transition">{children}</Link>;
}
