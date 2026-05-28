import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const supabase = createSupabaseServerClient();
  const [{ count: packs }, { count: puzzles }, { count: users }, { count: attempts }] = await Promise.all([
    supabase.from('packs').select('*', { count: 'exact', head: true }),
    supabase.from('puzzles').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('attempts').select('*', { count: 'exact', head: true }),
  ]);

  return (
    <>
      <div className="grid sm:grid-cols-4 gap-4 mb-8">
        <Stat label="Packs" value={packs ?? 0} />
        <Stat label="Puzzles" value={puzzles ?? 0} />
        <Stat label="Users" value={users ?? 0} />
        <Stat label="Attempts" value={attempts ?? 0} />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Action href="/admin/packs/new" title="Create a pack" desc="Set up a new lesson pack." />
        <Action href="/admin/packs" title="Manage packs & puzzles" desc="Edit existing packs, add puzzles, or upload PGN." />
        <Action href="/admin/plans" title="Manage subscription plans" desc="Change pricing, features, and Stripe price IDs." />
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-ink/10">
      <div className="font-display font-bold text-3xl">{value}</div>
      <div className="text-mute text-sm mt-1">{label}</div>
    </div>
  );
}

function Action({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="block bg-white p-5 rounded-2xl border border-ink/10 hover:border-forest-700/30 hover:shadow-md transition">
      <h3 className="font-display font-semibold text-lg mb-1">{title}</h3>
      <p className="text-mute text-sm">{desc}</p>
    </Link>
  );
}
