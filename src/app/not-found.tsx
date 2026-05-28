import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="max-w-2xl mx-auto px-6 py-24 text-center">
      <h1 className="font-display font-bold text-4xl mb-3">Not found.</h1>
      <p className="text-mute mb-6">That pack or page doesn't exist.</p>
      <Link href="/" className="text-forest-700 hover:text-forest-800 underline-offset-2 hover:underline">← Back to packs</Link>
    </section>
  );
}
