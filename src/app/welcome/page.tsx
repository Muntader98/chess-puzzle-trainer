import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function WelcomePage() {
  const user = await getCurrentUser();

  return (
    <section className="max-w-xl mx-auto px-6 py-20 text-center">
      <div className="text-6xl mb-6">✅</div>
      <h1 className="font-display font-bold text-4xl mb-3">Email confirmed.</h1>
      {user ? (
        <>
          <p className="text-mute text-lg mb-8">You're logged in as <strong className="text-ink">{user.email}</strong>. Time to solve some puzzles.</p>
          <Link href="/" className="inline-block bg-forest-700 hover:bg-forest-800 text-white font-semibold py-3 px-6 rounded-xl transition">
            Browse packs →
          </Link>
        </>
      ) : (
        <>
          <p className="text-mute text-lg mb-8">Your account is ready. Log in to start training.</p>
          <Link href="/login" className="inline-block bg-forest-700 hover:bg-forest-800 text-white font-semibold py-3 px-6 rounded-xl transition">
            Log in now →
          </Link>
        </>
      )}
    </section>
  );
}
