import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveSubscription, getCurrentProfile, getCurrentUser } from '@/lib/auth';
import PackFilters from '@/components/PackFilters';

export const dynamic = 'force-dynamic';

interface PackRow {
  id: string; slug: string; name: string; description: string | null;
  category: string; topic: string | null; lesson_number: number | null;
  is_free: boolean; preview_count: number; youtube_id: string | null;
  sort_order: number;
  puzzles: { count: number }[];
}

export default async function HomePage({ searchParams }: { searchParams: { topic?: string; category?: string } }) {
  const supabase = createSupabaseServerClient();
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  const sub = await getActiveSubscription();
  const greetingName = profile?.display_name || (user?.email ? user.email.split('@')[0] : null);
  const isSubscribed = !!sub;

  let query = supabase
    .from('packs')
    .select('id, slug, name, description, category, topic, lesson_number, is_free, preview_count, youtube_id, sort_order, puzzles(count)')
    .eq('is_published', true)
    .order('category', { ascending: true })
    .order('sort_order', { ascending: true });

  if (searchParams.topic) query = query.eq('topic', searchParams.topic);
  if (searchParams.category) query = query.eq('category', searchParams.category);

  const { data: packsRaw } = await query;
  const packs = (packsRaw ?? []) as PackRow[];

  const { data: topicsData } = await supabase.from('packs').select('topic').eq('is_published', true);
  const topics = Array.from(new Set((topicsData ?? []).map(r => r.topic).filter(Boolean))) as string[];

  const byCategory = new Map<string, PackRow[]>();
  for (const p of packs) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category)!.push(p);
  }

  return (
    <div>
      <section className="px-6 py-10 max-w-6xl mx-auto">
        <p className="text-forest-700 font-medium uppercase tracking-widest text-xs mb-3">
          {user ? `Welcome back${greetingName ? ', ' + greetingName : ''}` : 'Chess Puzzle Trainer'}
        </p>
        <h1 className="font-display font-bold text-4xl md:text-5xl mb-3">Train sharp tactics, one puzzle at a time.</h1>
        <p className="text-mute text-lg max-w-2xl">
          {isSubscribed
            ? 'Your subscription is active. All packs unlocked.'
            : user
              ? 'Solve free packs, or unlock everything with a subscription.'
              : 'Solve free packs to get started. Subscribe for full access.'}
        </p>
      </section>

      <PackFilters topics={topics} />

      <section className="px-6 max-w-6xl mx-auto pb-20 space-y-12">
        {[...byCategory.entries()].map(([cat, list]) => (
          <div key={cat}>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-semibold text-2xl capitalize">{cat}</h2>
              <span className="text-mute text-sm">{list.length} pack{list.length === 1 ? '' : 's'}</span>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {list.map(p => <PackCard key={p.id} pack={p} isSubscribed={isSubscribed} loggedIn={!!user} />)}
            </div>
          </div>
        ))}
        {packs.length === 0 && (
          <p className="text-mute text-center py-20">No packs match your filters.</p>
        )}
      </section>
    </div>
  );
}

function PackCard({ pack, isSubscribed, loggedIn }: { pack: PackRow; isSubscribed: boolean; loggedIn: boolean }) {
  const puzzleCount = pack.puzzles?.[0]?.count ?? 0;
  const playable = puzzleCount > 0;
  const locked = !pack.is_free && !isSubscribed && pack.preview_count === 0;
  const href = playable ? `/pack/${pack.slug}` : (locked ? '/pricing' : '#');

  const lockBadge = pack.is_free
    ? <span className="bg-forest-700/10 text-forest-700 text-xs font-bold px-2.5 py-1 rounded-full">Free</span>
    : <span className="bg-wood/15 text-wood text-xs font-bold px-2.5 py-1 rounded-full">🔒 Premium</span>;
  const youtubeBadge = pack.youtube_id ? <span className="bg-red-500/10 text-red-600 text-xs font-bold px-2.5 py-1 rounded-full ml-2">▶ Lesson</span> : null;

  const cta = !playable ? 'Coming soon'
    : pack.is_free ? 'Start →'
    : isSubscribed ? 'Start →'
    : pack.preview_count > 0 ? `Try ${pack.preview_count} free →`
    : 'Unlock with subscription';

  return (
    <Link href={href} className={`bg-white p-6 rounded-2xl border border-ink/10 hover:border-forest-700/30 hover:shadow-md transition cursor-pointer group block ${!playable ? 'opacity-75' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex flex-wrap items-center gap-2">{lockBadge}{youtubeBadge}</div>
        {pack.lesson_number != null && <span className="text-mute text-xs">Lesson {pack.lesson_number}</span>}
      </div>
      <h3 className="font-display font-bold text-xl mb-2 group-hover:text-forest-700 transition">{pack.name}</h3>
      <p className="text-mute text-sm mb-4 leading-relaxed">{pack.description}</p>
      <div className="flex items-center justify-between">
        <span className="text-xs text-mute">{puzzleCount} puzzle{puzzleCount === 1 ? '' : 's'}{pack.topic ? ` · ${pack.topic}` : ''}</span>
        <span className={`text-sm font-semibold ${playable ? 'text-forest-700' : 'text-mute'}`}>{cta}</span>
      </div>
    </Link>
  );
}
