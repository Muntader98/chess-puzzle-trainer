import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminAnalytics() {
  const supabase = createSupabaseServerClient();

  // Per-puzzle stats: total attempts, correct attempts, avg time.
  const { data: byPuzzle } = await supabase
    .from('attempts')
    .select('puzzle_id, is_correct, ms_to_solve, used_show_answer, puzzles!inner(prompt, question, packs!inner(name, slug))')
    .order('created_at', { ascending: false })
    .limit(2000);

  type Row = { puzzle_id: string; total: number; correct: number; revealed: number; sumMs: number; pack: string; prompt: string };
  const map = new Map<string, Row>();
  for (const a of (byPuzzle ?? []) as any[]) {
    const id = a.puzzle_id;
    const pack = a.puzzles?.packs?.name ?? '—';
    const prompt = a.puzzles?.prompt ?? a.puzzles?.question ?? '—';
    const r = map.get(id) ?? { puzzle_id: id, total: 0, correct: 0, revealed: 0, sumMs: 0, pack, prompt };
    r.total++;
    if (a.is_correct) r.correct++;
    if (a.used_show_answer) r.revealed++;
    if (a.ms_to_solve) r.sumMs += a.ms_to_solve;
    map.set(id, r);
  }

  const sorted = [...map.values()].sort((a, b) => (a.correct / a.total) - (b.correct / b.total));
  const mostMissed = sorted.slice(0, 25);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display font-semibold text-2xl">Analytics</h2>
        <Link href="/api/admin/attempts.csv" className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2 px-4 rounded-xl transition">Export CSV</Link>
      </div>

      <h3 className="font-display font-semibold text-lg mb-3">Most-missed puzzles (last 2 000 attempts)</h3>
      <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-mute text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Pack</th>
              <th className="text-left px-4 py-3">Puzzle</th>
              <th className="text-right px-4 py-3">Attempts</th>
              <th className="text-right px-4 py-3">Accuracy</th>
              <th className="text-right px-4 py-3">Revealed</th>
              <th className="text-right px-4 py-3">Avg time</th>
            </tr>
          </thead>
          <tbody>
            {mostMissed.map(r => (
              <tr key={r.puzzle_id} className="border-t border-ink/5">
                <td className="px-4 py-3">{r.pack}</td>
                <td className="px-4 py-3 max-w-md truncate">{r.prompt}</td>
                <td className="px-4 py-3 text-right">{r.total}</td>
                <td className="px-4 py-3 text-right">{Math.round((r.correct / r.total) * 100)}%</td>
                <td className="px-4 py-3 text-right">{r.revealed}</td>
                <td className="px-4 py-3 text-right">{r.total ? `${(r.sumMs / r.total / 1000).toFixed(1)}s` : '—'}</td>
              </tr>
            ))}
            {mostMissed.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-mute">No attempts logged yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
