'use client';
import { useState } from 'react';

export default function SubscribeButton({ planId, stripePriceId }: { planId: string; stripePriceId: string | null }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubscribe() {
    setLoading(true); setErr(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ plan_id: planId }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.error || 'Could not start checkout.'); return; }
      if (json.url) { window.location.href = json.url; return; }
      setErr('Stripe is not configured yet — see admin panel.');
    } catch (e: any) {
      setErr(e?.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button onClick={onSubscribe} disabled={loading || !stripePriceId}
        className="w-full bg-forest-700 hover:bg-forest-800 disabled:bg-ink/10 disabled:text-mute text-white font-semibold py-2.5 rounded-xl transition">
        {!stripePriceId ? 'Coming soon' : loading ? 'Starting checkout…' : 'Subscribe'}
      </button>
      {!stripePriceId && (
        <p className="text-mute text-xs mt-2 text-center">Stripe price ID not set — admin can add one in the panel.</p>
      )}
      {err && <p className="text-danger text-sm mt-2">{err}</p>}
    </>
  );
}
