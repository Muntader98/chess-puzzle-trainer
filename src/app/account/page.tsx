import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentProfile, getCurrentUser, getActiveSubscription } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account');
  const profile = await getCurrentProfile();
  const sub = await getActiveSubscription();
  const supabase = createSupabaseServerClient();

  const { count: attemptsCount } = await supabase
    .from('attempts').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
  const { count: correctCount } = await supabase
    .from('attempts').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_correct', true).eq('used_show_answer', false);
  const { count: openMistakes } = await supabase
    .from('mistakes').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('resolved', false);

  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="font-display font-bold text-4xl mb-2">Account</h1>
      <p className="text-mute mb-8">{profile?.email}</p>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Stat label="Attempts" value={String(attemptsCount ?? 0)} />
        <Stat label="First-try correct" value={String(correctCount ?? 0)} accent />
        <Stat label="Open mistakes" value={String(openMistakes ?? 0)} />
      </div>

      <div className="bg-white p-6 rounded-2xl border border-ink/10 mb-6">
        <h2 className="font-display font-semibold text-xl mb-3">Subscription</h2>
        {sub ? (
          <>
            <p className="text-mute mb-1">Plan: <strong className="text-ink">{sub.plan_id}</strong></p>
            <p className="text-mute mb-1">Status: <strong className="text-forest-700">{sub.status}</strong></p>
            {sub.current_period_end && (
              <p className="text-mute">Renews: {new Date(sub.current_period_end).toLocaleDateString()}</p>
            )}
          </>
        ) : (
          <>
            <p className="text-mute mb-4">No active subscription. Unlock all premium packs.</p>
            <Link href="/pricing" className="inline-block bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2 px-4 rounded-xl transition">See plans →</Link>
          </>
        )}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-ink/10">
        <h2 className="font-display font-semibold text-xl mb-3">Password</h2>
        <Link href="/forgot-password" className="text-forest-700 hover:text-forest-800 font-medium underline-offset-2 hover:underline">Send password reset email →</Link>
      </div>
    </section>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-ink/10 text-center">
      <div className={`font-display font-bold text-3xl ${accent ? 'text-forest-700' : ''}`}>{value}</div>
      <div className="text-mute text-sm mt-1">{label}</div>
    </div>
  );
}
