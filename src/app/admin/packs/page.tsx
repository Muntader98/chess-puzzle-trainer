import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPacksList() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from('packs')
    .select('id, slug, name, category, topic, lesson_number, is_free, is_published, sort_order, puzzles(count)')
    .order('category', { ascending: true })
    .order('sort_order', { ascending: true });

  const packs = (data ?? []) as any[];

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-semibold text-2xl">Packs</h2>
        <Link href="/admin/packs/new" className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2 px-4 rounded-xl transition">+ New pack</Link>
      </div>

      <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-mute text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Lesson</th>
              <th className="text-left px-4 py-3">Puzzles</th>
              <th className="text-left px-4 py-3">Access</th>
              <th className="text-left px-4 py-3">Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {packs.map(p => (
              <tr key={p.id} className="border-t border-ink/5 hover:bg-cream/40">
                <td className="px-4 py-3">
                  <div className="font-medium">{p.name}</div>
                  <div className="text-mute text-xs">{p.slug}</div>
                </td>
                <td className="px-4 py-3 capitalize">{p.category}{p.topic ? ` · ${p.topic}` : ''}</td>
                <td className="px-4 py-3">{p.lesson_number ?? '—'}</td>
                <td className="px-4 py-3">{p.puzzles?.[0]?.count ?? 0}</td>
                <td className="px-4 py-3">{p.is_free ? <span className="text-forest-700">Free</span> : <span className="text-wood">Premium</span>}</td>
                <td className="px-4 py-3">{p.is_published ? 'Published' : <span className="text-mute">Draft</span>}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/packs/${p.id}`} className="text-forest-700 hover:text-forest-800 font-medium underline-offset-2 hover:underline">Edit →</Link>
                </td>
              </tr>
            ))}
            {packs.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-mute">No packs yet. Create one.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
