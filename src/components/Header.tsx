import Link from 'next/link';
import { isAdminEmail } from '@/lib/auth';
import SignOutButton from './SignOutButton';

interface Props { profile: { email?: string | null; display_name?: string | null; is_admin?: boolean | null } | null }

export default function Header({ profile }: Props) {
  const showAdmin = !!profile && (profile.is_admin || isAdminEmail(profile.email));
  return (
    <header className="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-ink/10">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="text-2xl">♞</span>
          <span className="font-display font-bold text-xl">Chess Puzzle Trainer</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          {profile ? (
            <>
              <Link href="/review" className="text-mute hover:text-ink transition">Review mistakes</Link>
              <Link href="/account" className="text-mute hover:text-ink transition">Account</Link>
              {showAdmin && <Link href="/admin" className="text-forest-700 font-medium hover:text-forest-800 transition">Admin</Link>}
              <span className="text-mute hidden sm:inline">{profile.display_name || profile.email}</span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/pricing" className="text-mute hover:text-ink transition">Pricing</Link>
              <Link href="/login" className="text-mute hover:text-ink transition">Log in</Link>
              <Link href="/signup" className="bg-forest-700 hover:bg-forest-800 text-white px-4 py-2 rounded-full font-medium transition">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
