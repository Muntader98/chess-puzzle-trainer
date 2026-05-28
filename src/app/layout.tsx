import './globals.css';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import { getCurrentProfile } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Chess Puzzle Trainer',
  description: 'Train sharp tactics, one puzzle at a time.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="overflow-x-hidden">
        <Header profile={profile} />
        <main>{children}</main>
        <footer className="border-t border-ink/10 bg-white/50">
          <div className="max-w-6xl mx-auto px-6 py-8 text-sm text-mute text-center">
            <p>Chess Puzzle Trainer</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
