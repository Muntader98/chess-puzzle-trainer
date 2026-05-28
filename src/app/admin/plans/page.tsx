import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function PlansAdminList() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.from('plans').select('*').order('sort_order', { ascending: true });
  const plans = data ?? [];
  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-semibold text-2xl">Subscription plans</h2>
        <Link href="/admin/plans/new" className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2 px-4 rounded-xl transition">+ New plan</Link>
      </div>

      <p className="text-mute text-sm mb-6 max-w-2xl">
        Edit pricing, features, and Stripe price IDs here — no code changes needed. After creating a Stripe product/price in your dashboard,
        paste the Stripe price ID into the plan to activate checkout.
      </p>

      <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-mute text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Plan</th>
              <th className="text-left px-4 py-3">Price</th>
              <th className="text-left px-4 py-3">Interval</th>
              <th className="text-left px-4 py-3">Stripe price ID</th>
              <th className="text-left px-4 py-3">Active</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {plans.map(p => (
              <tr key={p.id} className="border-t border-ink/5">
                <td className="px-4 py-3">
                  <div className="font-medium">{p.name}</div>
                  <div className="text-mute text-xs">{p.id}</div>
                </td>
                <td className="px-4 py-3">${(p.price_cents / 100).toFixed(2)} {p.currency.toUpperCase()}</td>
                <td className="px-4 py-3 capitalize">{p.interval}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.stripe_price_id || <span className="text-mute italic">not set</span>}</td>
                <td className="px-4 py-3">{p.is_active ? 'Yes' : <span className="text-mute">No</span>}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/plans/${p.id}`} className="text-forest-700 hover:text-forest-800 font-medium underline-offset-2 hover:underline">Edit →</Link>
                </td>
              </tr>
            ))}
            {plans.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-mute">No plans yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
