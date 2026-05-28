'use client';
import { useState } from 'react';
import { createPuzzle } from '@/app/admin/packs/actions';

export default function PuzzleEditor({ packId, nextPosition }: { packId: string; nextPosition: number }) {
  const [type, setType] = useState<'move' | 'mc'>('move');
  const [optionCount, setOptionCount] = useState(4);
  const action = createPuzzle.bind(null, packId);

  return (
    <form action={action} className="bg-white p-6 rounded-2xl border border-ink/10 space-y-4 max-w-2xl">
      <div className="flex gap-3">
        <Toggle label="Move-based" active={type === 'move'} onClick={() => setType('move')} />
        <Toggle label="Multiple choice" active={type === 'mc'} onClick={() => setType('mc')} />
      </div>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="position" value={nextPosition} />

      <Field label="FEN" name="fen" required placeholder="e.g. 6k1/5ppp/8/8/8/8/8/R6K w - - 0 1" />

      {type === 'move' ? (
        <>
          <Field label="Prompt" name="prompt" defaultValue="White to move. Find the best move." />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Solution (UCI, e.g. a1a8 or e7e8q)" name="solution_uci" required />
            <Field label="Solution (SAN, optional)" name="solution_san" />
          </div>
        </>
      ) : (
        <>
          <Field label="Prompt (top-line)" name="prompt" defaultValue="Black to move." />
          <Field label="Question" name="question" required placeholder="Is the bishop on c5 safe?" />
          <div className="space-y-2">
            <p className="text-sm font-medium">Options (select the correct one)</p>
            {Array.from({ length: optionCount }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="correct_idx" value={i} defaultChecked={i === 0} />
                <input name={`opt_text_${i}`} placeholder={`Option ${String.fromCharCode(65+i)}`}
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
              </div>
            ))}
            {optionCount < 6 && (
              <button type="button" onClick={() => setOptionCount(c => c + 1)} className="text-forest-700 hover:underline-offset-2 hover:underline text-sm">+ Add option</button>
            )}
          </div>
        </>
      )}

      <Textarea label="Explanation" name="explanation" />

      <button className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 px-5 rounded-xl transition">Add puzzle</button>
    </form>
  );
}

function Field({ label, name, defaultValue, placeholder, required }:
  { label: string; name: string; defaultValue?: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <input name={name} defaultValue={defaultValue} placeholder={placeholder} required={required}
        className="w-full px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}

function Textarea({ label, name }: { label: string; name: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <textarea name={name} rows={3}
        className="w-full px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}

function Toggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`px-4 py-2 rounded-full font-medium transition ${active ? 'bg-forest-700 text-white' : 'bg-white border border-ink/10'}`}>
      {label}
    </button>
  );
}
