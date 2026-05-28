'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setErr(error.message); return; }
    const next = new URLSearchParams(window.location.search).get('next') || '/';
    router.push(next);
    router.refresh();
  }

  return (
    <>
      <h1 className="font-display font-bold text-3xl mb-2">Welcome back</h1>
      <p className="text-mute mb-6">Log in to keep training.</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={setEmail} required autoComplete="email" />
        <Field label="Password" type="password" value={password} onChange={setPassword} required autoComplete="current-password" />
        {err && <p className="text-danger text-sm">{err}</p>}
        <button disabled={loading} className="w-full bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-60">
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <div className="mt-6 text-sm text-mute flex justify-between">
        <Link href="/forgot-password" className="hover:text-ink underline-offset-2 hover:underline">Forgot password?</Link>
        <Link href="/signup" className="hover:text-ink underline-offset-2 hover:underline">Create account</Link>
      </div>
    </>
  );
}

function Field({ label, type, value, onChange, required, autoComplete }:
  { label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean; autoComplete?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} required={required} autoComplete={autoComplete}
        className="w-full px-4 py-2.5 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}
