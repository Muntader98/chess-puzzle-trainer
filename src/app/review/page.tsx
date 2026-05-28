import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/review');
  const supabase = createSupabaseServerClient();

  const { data: rows } = await supabase
    .from('mistakes')
    .select('puzzle_id, created_at, puzzles!inner(id, prompt, fen, pack_id, packs!inner(slug, name))')
    .eq('user_id', user.id)
    .eq('resolved', false)
    .order('created_at', { ascending: false });

  const list = (rows ?? []) as any[];
  const byPack = new Map<string, { slug: string; name: string; count: number }>();
  for (const r of list) {
    const p = r.puzzles?.packs;
    if (!p) continue;
    const key = p.slug;
    if (!byPack.has(key)) byPack.set(key, { slug: p.slug, name: p.name, count: 0 });
    byPack.get(key)!.count++;
  }

  return (
    <section className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="font-display font-bold text-4xl mb-2">Review mistakes</h1>
      <p className="text-mute mb-8">Puzzles you missed or revealed. Solve them again to clear from this list.</p>

      {list.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-ink/10 text-center">
          <p className="text-mute">No mistakes flagged yet. Go solve some puzzles.</p>
          <Link href="/" className="inline-block mt-4 text-forest-700 hover:text-forest-800 underline-offset-2 hover:underline">Browse packs →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {[...byPack.values()].map(p => (
            <Link key={p.slug} href={`/pack/${p.slug}`} className="block bg-white p-5 rounded-2xl border border-ink/10 hover:border-forest-700/30 hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-semibold text-lg">{p.name}</h3>
                  <p className="text-mute text-sm mt-1">{p.count} puzzle{p.count === 1 ? '' : 's'} to review</p>
                </div>
                <span className="text-forest-700 font-semibold text-sm">Open pack →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
