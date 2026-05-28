import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveSubscription, getCurrentUser } from '@/lib/auth';
import SubscribeButton from '@/components/SubscribeButton';
import type { Plan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PricingPage() {
  const supabase = createSupabaseServerClient();
  const user = await getCurrentUser();
  const sub = await getActiveSubscription();
  const { data } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  const plans = (data ?? []) as Plan[];

  return (
    <section className="max-w-5xl mx-auto px-6 py-16">
      <p className="text-forest-700 font-medium uppercase tracking-widest text-xs mb-3 text-center">Pricing</p>
      <h1 className="font-display font-bold text-4xl md:text-5xl mb-3 text-center">Unlock every pack.</h1>
      <p className="text-mute text-lg max-w-2xl mx-auto text-center mb-10">All plans give you full access to every pack — current and future.</p>

      <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {plans.map(plan => (
          <div key={plan.id} className="bg-white p-8 rounded-2xl border border-ink/10 hover:shadow-md transition">
            <h2 className="font-display font-bold text-2xl mb-1">{plan.name}</h2>
            <p className="text-mute text-sm mb-4">{plan.description}</p>
            <div className="mb-6">
              <span className="font-display font-bold text-4xl">${(plan.price_cents / 100).toFixed(2)}</span>
              <span className="text-mute">/{plan.interval === 'year' ? 'yr' : plan.interval === 'month' ? 'mo' : ''}</span>
            </div>
            <ul className="space-y-2 text-sm mb-6">
              {(plan.features ?? []).map((f, i) => (
                <li key={i} className="flex items-start gap-2"><span className="text-forest-700">✓</span><span>{f}</span></li>
              ))}
            </ul>
            {sub ? (
              <button disabled className="w-full bg-ink/5 text-mute font-semibold py-2.5 rounded-xl">Already subscribed</button>
            ) : !user ? (
              <Link href={`/signup?next=/pricing`} className="block w-full text-center bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition">Sign up to subscribe</Link>
            ) : (
              <SubscribeButton planId={plan.id} stripePriceId={plan.stripe_price_id} />
            )}
          </div>
        ))}
      </div>
      {plans.length === 0 && <p className="text-mute text-center">No active plans yet — admin can add them in the panel.</p>}
    </section>
  );
}
