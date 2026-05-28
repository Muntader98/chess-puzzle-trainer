'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setInfo(null); setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${siteUrl}/auth/callback`,
      },
    });
    setLoading(false);
    if (error) { setErr(error.message); return; }
    if (data.session) { router.push('/'); router.refresh(); return; }
    setInfo('Check your email to confirm your account, then log in.');
  }

  return (
    <>
      <h1 className="font-display font-bold text-3xl mb-2">Create your account</h1>
      <p className="text-mute mb-6">Track progress, save mistakes, unlock premium packs.</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Display name" type="text" value={name} onChange={setName} required />
        <Field label="Email" type="email" value={email} onChange={setEmail} required autoComplete="email" />
        <Field label="Password" type="password" value={password} onChange={setPassword} required minLength={6} autoComplete="new-password" />
        {err && <p className="text-danger text-sm">{err}</p>}
        {info && <p className="text-forest-700 text-sm">{info}</p>}
        <button disabled={loading} className="w-full bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-60">
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="mt-6 text-sm text-mute">
        Already have an account? <Link href="/login" className="hover:text-ink underline-offset-2 hover:underline">Log in</Link>
      </p>
    </>
  );
}

function Field({ label, type, value, onChange, required, minLength, autoComplete }:
  { label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean; minLength?: number; autoComplete?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} required={required} minLength={minLength} autoComplete={autoComplete}
        className="w-full px-4 py-2.5 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}
