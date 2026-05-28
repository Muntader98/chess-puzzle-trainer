'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setInfo(null); setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/reset-password`,
    });
    setLoading(false);
    if (error) { setErr(error.message); return; }
    setInfo('If that email exists, we sent a reset link. Check your inbox.');
  }

  return (
    <>
      <h1 className="font-display font-bold text-3xl mb-2">Reset password</h1>
      <p className="text-mute mb-6">We'll email you a link.</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Email</span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"
            className="w-full px-4 py-2.5 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
        </label>
        {err && <p className="text-danger text-sm">{err}</p>}
        {info && <p className="text-forest-700 text-sm">{info}</p>}
        <button disabled={loading} className="w-full bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-60">
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="mt-6 text-sm text-mute">
        <Link href="/login" className="hover:text-ink underline-offset-2 hover:underline">← Back to log in</Link>
      </p>
    </>
  );
}
