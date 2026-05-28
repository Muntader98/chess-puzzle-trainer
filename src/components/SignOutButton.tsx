'use client';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useRouter } from 'next/navigation';

export default function SignOutButton() {
  const router = useRouter();
  const onClick = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };
  return (
    <button onClick={onClick} className="text-mute hover:text-ink transition underline-offset-2 hover:underline">
      Sign out
    </button>
  );
}
