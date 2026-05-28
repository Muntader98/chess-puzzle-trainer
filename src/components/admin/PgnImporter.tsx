'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function PgnImporter({ packId }: { packId: string }) {
  const router = useRouter();
  const [pgn, setPgn] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const text = await f.text();
    setPgn(text);
  }

  async function onImport() {
    setBusy(true); setErr(null); setInfo(null);
    try {
      const res = await fetch('/api/admin/pgn-import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pack_id: packId, pgn }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.error || 'Import failed.'); return; }
      setInfo(`Imported ${json.imported} puzzle${json.imported === 1 ? '' : 's'}.`);
      setPgn('');
      router.refresh();
    } catch (e: any) {
      setErr(e?.message ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-ink/10 max-w-2xl">
      <h4 className="font-display font-semibold text-lg mb-2">Import puzzles from PGN</h4>
      <p className="text-mute text-sm mb-3">
        Paste one or more PGN games. Each game becomes one move-based puzzle, with the FEN from the
        position before the last main-line move and that move as the solution. Use <code className="text-xs bg-ink/5 px-1 rounded">[FEN "…"]</code>
        plus a single move per game for a starting-position-style puzzle.
      </p>
      <input type="file" accept=".pgn,text/plain" onChange={onFile} className="block mb-3 text-sm" />
      <textarea value={pgn} onChange={e => setPgn(e.target.value)} rows={8} placeholder="[Event &quot;…&quot;]\n[FEN &quot;6k1/5ppp/…&quot;]\n\n1. Ra8#"
        className="w-full font-mono text-xs px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
      {err && <p className="text-danger text-sm mt-2">{err}</p>}
      {info && <p className="text-forest-700 text-sm mt-2">{info}</p>}
      <button onClick={onImport} disabled={busy || !pgn.trim()}
        className="mt-3 bg-forest-700 hover:bg-forest-800 disabled:bg-ink/10 disabled:text-mute text-white font-semibold py-2 px-4 rounded-xl transition">
        {busy ? 'Importing…' : 'Import PGN'}
      </button>
    </div>
  );
}
