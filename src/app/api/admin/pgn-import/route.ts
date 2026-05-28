import { NextResponse, type NextRequest } from 'next/server';
import { Chess } from 'chess.js';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

interface Body { pack_id: string; pgn: string }

// Split a multi-game PGN into individual game strings.
// PGN games are separated by a blank line between the moves of one game and
// the [Event "…"] tag of the next.
function splitPgn(raw: string): string[] {
  const games: string[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let buf: string[] = [];
  let inMoves = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[')) {
      if (inMoves) {
        if (buf.length) games.push(buf.join('\n').trim());
        buf = [];
        inMoves = false;
      }
      buf.push(line);
    } else {
      if (trimmed) inMoves = true;
      buf.push(line);
    }
  }
  if (buf.length) games.push(buf.join('\n').trim());
  return games.filter(g => g.length > 0);
}

interface ParsedPuzzle {
  fen: string;
  solution_uci: string;
  solution_san: string;
  prompt: string;
  explanation: string;
  source_pgn: string;
}

function parseGameToPuzzle(pgn: string): ParsedPuzzle | null {
  const game = new Chess();
  try { (game as any).loadPgn(pgn); } catch { return null; }

  const history = game.history({ verbose: true }) as any[];
  if (history.length === 0) return null;

  const last = history[history.length - 1];
  const replay = new Chess();
  const headers = (game as any).header() as Record<string, string>;
  if (headers.FEN) {
    try { replay.load(headers.FEN); } catch { /* ignore */ }
  } else {
    replay.reset();
  }
  for (let i = 0; i < history.length - 1; i++) {
    const m = history[i];
    try { replay.move({ from: m.from, to: m.to, promotion: m.promotion }); } catch { return null; }
  }

  const fen = replay.fen();
  const promo = last.promotion ? last.promotion : '';
  const solution_uci = `${last.from}${last.to}${promo}`;
  const solution_san = last.san;
  const sideToMove = replay.turn() === 'w' ? 'White' : 'Black';

  return {
    fen,
    solution_uci,
    solution_san,
    prompt: `${sideToMove} to move. Find the best move.`,
    explanation: headers.Annotation || headers.Comment || '',
    source_pgn: pgn,
  };
}

export async function POST(req: NextRequest) {
  const r = await requireAdmin();
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 403 });

  const { pack_id, pgn } = await req.json() as Body;
  if (!pack_id || !pgn) return NextResponse.json({ error: 'bad_request' }, { status: 400 });

  const games = splitPgn(pgn);
  const parsed = games.map(parseGameToPuzzle).filter(Boolean) as ParsedPuzzle[];
  if (parsed.length === 0) return NextResponse.json({ error: 'no_valid_games_found' }, { status: 400 });

  const svc = createSupabaseServiceClient();

  // Find next position number.
  const { data: existing } = await svc.from('puzzles').select('position').eq('pack_id', pack_id).order('position', { ascending: false }).limit(1);
  let nextPos = (existing?.[0]?.position ?? -1) + 1;

  const rows = parsed.map(p => ({
    pack_id, type: 'move' as const,
    position: nextPos++,
    fen: p.fen,
    prompt: p.prompt,
    solution_uci: p.solution_uci,
    solution_san: p.solution_san,
    explanation: p.explanation,
    source_pgn: p.source_pgn,
  }));

  const { error } = await svc.from('puzzles').insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ imported: rows.length });
}
