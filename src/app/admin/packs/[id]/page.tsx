import { notFound } from 'next/navigation';
import Link from 'next/link';
import PackForm from '@/components/admin/PackForm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updatePack, deletePack, deletePuzzle } from '../actions';
import PuzzleEditor from '@/components/admin/PuzzleEditor';
import PgnImporter from '@/components/admin/PgnImporter';

export const dynamic = 'force-dynamic';

export default async function EditPackPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: pack } = await supabase.from('packs').select('*').eq('id', params.id).maybeSingle();
  if (!pack) notFound();

  const { data: puzzlesRaw } = await supabase
    .from('puzzles').select('*').eq('pack_id', pack.id).order('position', { ascending: true });
  const puzzles = puzzlesRaw ?? [];

  const updateBound = updatePack.bind(null, pack.id);
  const deleteBound = deletePack.bind(null, pack.id);

  return (
    <>
      <Link href="/admin/packs" className="text-mute hover:text-ink text-sm">← All packs</Link>
      <h2 className="font-display font-semibold text-2xl mt-2 mb-4">Edit: {pack.name}</h2>

      <PackForm action={updateBound} pack={pack} submitLabel="Save changes" />

      <form action={deleteBound} className="mt-3 max-w-2xl">
        <button className="text-danger hover:underline-offset-2 hover:underline text-sm" formAction={deleteBound}>Delete pack</button>
      </form>

      <div className="my-10 border-t border-ink/10" />

      <h3 className="font-display font-semibold text-2xl mb-4">Puzzles ({puzzles.length})</h3>

      <PgnImporter packId={pack.id} />

      <div className="my-6" />

      <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-mute text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3 w-12">#</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Prompt / question</th>
              <th className="text-left px-4 py-3">Solution</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {puzzles.map(pz => (
              <tr key={pz.id} className="border-t border-ink/5">
                <td className="px-4 py-3 text-mute">{pz.position}</td>
                <td className="px-4 py-3">{pz.type === 'mc' ? 'Multiple choice' : 'Move'}</td>
                <td className="px-4 py-3 max-w-md truncate">{pz.prompt || pz.question}</td>
                <td className="px-4 py-3 font-mono text-xs">{pz.solution_uci || (pz.options ? `${(pz.options as any[]).filter((o: any) => o.correct).length} correct` : '—')}</td>
                <td className="px-4 py-3 text-right">
                  <form action={deletePuzzle.bind(null, pack.id, pz.id)}>
                    <button className="text-danger hover:underline-offset-2 hover:underline">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
            {puzzles.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-mute">No puzzles yet. Add one below or import a PGN.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h3 className="font-display font-semibold text-xl mb-4">Add a puzzle</h3>
      <PuzzleEditor packId={pack.id} nextPosition={puzzles.length} />
    </>
  );
}
