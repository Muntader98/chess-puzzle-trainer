'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (password !== confirm) { setErr('Passwords do not match.'); return; }
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { setErr(error.message); return; }
    router.push('/');
    router.refresh();
  }

  return (
    <>
      <h1 className="font-display font-bold text-3xl mb-2">Set a new password</h1>
      <p className="text-mute mb-6">Pick something you'll remember.</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">New password</span>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}
            className="w-full px-4 py-2.5 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Confirm password</span>
          <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={6}
            className="w-full px-4 py-2.5 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
        </label>
        {err && <p className="text-danger text-sm">{err}</p>}
        <button disabled={loading} className="w-full bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-60">
          {loading ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </>
  );
}
