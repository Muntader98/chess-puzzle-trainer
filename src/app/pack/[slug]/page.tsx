import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getActiveSubscription, getCurrentUser } from '@/lib/auth';
import PuzzlePlayer from '@/components/PuzzlePlayer';
import type { Puzzle } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PackPage({ params }: { params: { slug: string } }) {
  const supabase = createSupabaseServerClient();
  const user = await getCurrentUser();

  const { data: pack } = await supabase
    .from('packs')
    .select('*')
    .eq('slug', params.slug)
    .eq('is_published', true)
    .maybeSingle();

  if (!pack) notFound();

  // Require login to play (free packs included — keeps progress per user).
  if (!user) {
    redirect(`/login?next=/pack/${params.slug}`);
  }

  const sub = await getActiveSubscription();
  const isSubscribed = !!sub;

  // Fetch all puzzles ordered by position; RLS will already strip out gated rows.
  const { data: puzzlesRaw } = await supabase
    .from('puzzles')
    .select('id, pack_id, position, type, fen, prompt, solution_uci, solution_san, question, options, explanation')
    .eq('pack_id', pack.id)
    .order('position', { ascending: true });

  const puzzles = (puzzlesRaw ?? []) as Puzzle[];
  if (puzzles.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center">
        <h1 className="font-display font-bold text-3xl mb-3">{pack.name}</h1>
        <p className="text-mute mb-6">This pack is empty. Check back soon.</p>
        <Link href="/" className="text-forest-700 hover:text-forest-800 underline-offset-2 hover:underline">← Back to packs</Link>
      </div>
    );
  }

  return (
    <PuzzlePlayer
      pack={{
        id: pack.id, slug: pack.slug, name: pack.name, description: pack.description,
        category: pack.category, topic: pack.topic, lesson_number: pack.lesson_number,
        is_free: pack.is_free, preview_count: pack.preview_count, youtube_id: pack.youtube_id,
        cover_image_url: pack.cover_image_url, sort_order: pack.sort_order, is_published: pack.is_published,
      }}
      puzzles={puzzles}
      isSubscribed={isSubscribed}
    />
  );
}
