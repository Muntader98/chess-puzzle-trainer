// Run with: node --env-file=.env.local scripts/seed-puzzles.mjs
import { createClient } from '@supabase/supabase-js';
import { Chess } from 'chess.js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Missing env vars'); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });

async function packIdBySlug(slug) {
  const { data, error } = await sb.from('packs').select('id').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function ensurePack(p) {
  const existing = await packIdBySlug(p.slug);
  if (existing) return existing;
  const { data, error } = await sb.from('packs').insert(p).select('id').single();
  if (error) throw error;
  return data.id;
}

async function clearPack(packId) {
  await sb.from('puzzles').delete().eq('pack_id', packId);
}

function validateMovePuzzle(fen, uci) {
  try {
    const g = new Chess(fen);
    const from = uci.slice(0, 2), to = uci.slice(2, 4);
    const promo = uci.slice(4) || undefined;
    const move = g.move({ from, to, promotion: promo || 'q' });
    return move ? { san: move.san } : null;
  } catch { return null; }
}

async function insertMove(packId, position, fen, uci, prompt, explanation) {
  const v = validateMovePuzzle(fen, uci);
  if (!v) { console.error(`  ✗ Invalid: ${uci} on ${fen}`); return false; }
  const { error } = await sb.from('puzzles').insert({
    pack_id: packId, position, type: 'move', fen,
    solution_uci: uci, solution_san: v.san, prompt, explanation,
  });
  if (error) { console.error('  ✗', error.message); return false; }
  console.log(`  ✓ #${position} ${v.san}`);
  return true;
}

async function insertMc(packId, position, fen, prompt, question, options, explanation) {
  const { error } = await sb.from('puzzles').insert({
    pack_id: packId, position, type: 'mc', fen, prompt, question, options, explanation,
  });
  if (error) { console.error('  ✗', error.message); return false; }
  console.log(`  ✓ #${position} MC`);
  return true;
}

// ─────────────────────────────────────────────────────────────────────
// Mate in 1 — 5 verified puzzles
// ─────────────────────────────────────────────────────────────────────
console.log('\n→ Mate in 1');
{
  const id = await packIdBySlug('mate-in-1');
  if (!id) throw new Error('mate-in-1 pack missing');
  await clearPack(id);
  const list = [
    ['6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', 'a1a8',
      'White to move. Mate in 1.',
      'Ra8# — back-rank mate. The king is hemmed in by its own f7, g7, and h7 pawns.'],
    ['6k1/5ppp/8/8/8/8/8/Q6K w - - 0 1', 'a1a8',
      'White to move. Mate in 1.',
      'Qa8# — same back-rank pattern, this time with the queen sweeping the 8th rank.'],
    ['6rk/6pn/8/6N1/8/8/8/7K w - - 0 1', 'g5f7',
      'White to move. Mate in 1.',
      'Nf7# — the smothered mate. The knight attacks h8 and Black\'s own pieces (R, P, N) cover every escape square.'],
    ['8/4N1pk/8/8/8/8/8/K6R w - - 0 1', 'h1h4',
      'White to move. Mate in 1 (Anastasia\'s pattern).',
      'Rh4# — Anastasia\'s mate. The rook checks along the h-file. The knight on e7 covers g6 and g8, the g7 pawn blocks Kg7, and h6/h8 stay on the h-file.'],
    ['r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'f3f7',
      'White to move. Mate in 1 (Scholar\'s mate).',
      'Qxf7# — supported by the bishop on c4. The king cannot take (f7 is defended), every adjacent square is occupied or attacked, and nothing can block.'],
  ];
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    if (await insertMove(id, i, list[i][0], list[i][1], list[i][2], list[i][3])) n++;
  }
  console.log(`  ${n}/${list.length} inserted`);
}

// ─────────────────────────────────────────────────────────────────────
// Knight Forks — 3 verified puzzles
// ─────────────────────────────────────────────────────────────────────
console.log('\n→ Knight Forks');
{
  const id = await packIdBySlug('forks');
  if (!id) throw new Error('forks pack missing');
  await clearPack(id);
  const list = [
    ['k3r3/8/8/1N6/8/8/8/7K w - - 0 1', 'b5c7',
      'White to move. Find the winning fork.',
      'Nc7+ is a royal fork — checks the king on a8 and attacks the rook on e8. After the king moves (e.g. Ka7), Nxe8 wins the rook.'],
    ['5q1k/8/8/4N3/8/8/8/4K3 w - - 0 1', 'e5g6',
      'White to move. Win the queen.',
      'Ng6+ forks the king on h8 and the queen on f8. The king must move, then Nxf8 wins the queen.'],
    ['4k3/7r/8/8/4N3/8/8/4K3 w - - 0 1', 'e4f6',
      'White to move. Find the fork.',
      'Nf6+ attacks the king on e8 and the rook on h7 simultaneously. The king has to step away and Nxh7 wins the rook.'],
  ];
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    if (await insertMove(id, i, list[i][0], list[i][1], list[i][2], list[i][3])) n++;
  }
  console.log(`  ${n}/${list.length} inserted`);
}

// ─────────────────────────────────────────────────────────────────────
// Rook Endgames Basics — 4 multiple-choice technique questions
// ─────────────────────────────────────────────────────────────────────
console.log('\n→ Rook Endgames Basics');
{
  const id = await packIdBySlug('rook-endings');
  if (!id) throw new Error('rook-endings pack missing');
  await clearPack(id);
  const items = [
    [0,
     '1K6/1P6/8/8/8/8/8/r5k1 w - - 0 1',
     'White to move.',
     'This is the Lucena Position. What is the winning idea for White?',
     [
       { text: '"Building a bridge" — bring the king out, then use the rook on the 4th rank to shield it from checks.', correct: true },
       { text: 'Push the b-pawn to b8 immediately.', correct: false },
       { text: 'Trade rooks straight away.', correct: false },
       { text: 'Move the king back to a8 and wait.', correct: false },
     ],
     'The Lucena is the textbook winning K+R+P vs K+R position with the pawn on the 7th rank. The king walks out (b7→c7), then the rook is placed on the 4th rank to block lateral checks once the king finally crosses — that\'s the "bridge".'],
    [1,
     '4k3/R7/4P3/3K4/8/8/8/r7 b - - 0 1',
     'Black to move.',
     'This is the Philidor Position (defender to move). What is Black\'s drawing plan?',
     [
       { text: 'Keep the rook on the 6th rank (3rd from Black) until the pawn pushes, then check the white king from behind.', correct: true },
       { text: 'Trade rooks immediately.', correct: false },
       { text: 'Run the king to the corner.', correct: false },
       { text: 'Push the rook all the way down the file.', correct: false },
     ],
     'Philidor: the defender holds the 3rd rank (counting from the defender) so the enemy king cannot advance. When the pawn is pushed up to that rank, the rook drops behind and gives perpetual checks the white king cannot escape.'],
    [2,
     '8/8/8/8/k7/8/4P3/4K2R w K - 0 1',
     'White to move.',
     'General principle: where do rooks belong relative to passed pawns?',
     [
       { text: 'Behind the passed pawn — yours, to support; your opponent\'s, to restrain.', correct: true },
       { text: 'In front of the passed pawn.', correct: false },
       { text: 'Always next to the king.', correct: false },
       { text: 'On the same rank as the enemy king.', correct: false },
     ],
     'Tarrasch\'s rule: "Rooks belong behind passed pawns." A rook in front of its own pawn must move out of the way to let the pawn advance, losing tempo. Behind, it pushes the pawn forward without ever needing to move.'],
    [3,
     '8/3k4/8/8/8/8/3KP3/8 w - - 0 1',
     'White to move.',
     'In a King + Pawn vs King endgame, what is the most important principle for the stronger side?',
     [
       { text: 'The king must lead the pawn forward — get the king to the 6th rank in front of the pawn before pushing.', correct: true },
       { text: 'Push the pawn as fast as possible.', correct: false },
       { text: 'Keep the pawn behind the king at all times.', correct: false },
       { text: 'Trade pieces whenever possible.', correct: false },
     ],
     'The king has to escort the pawn. Reaching the 6th rank ahead of the pawn (with the opposition) guarantees promotion. Pushing the pawn first usually allows the defending king to blockade in front of it.'],
  ];
  let n = 0;
  for (const [pos, fen, prompt, q, opts, exp] of items) {
    if (await insertMc(id, pos, fen, prompt, q, opts, exp)) n++;
  }
  console.log(`  ${n}/${items.length} inserted`);
}

// ─────────────────────────────────────────────────────────────────────
// Hanging Pieces — board-vision MC drills (new pack)
// ─────────────────────────────────────────────────────────────────────
console.log('\n→ Hanging Pieces (new pack)');
{
  const id = await ensurePack({
    slug: 'hanging-pieces',
    name: 'Hanging Pieces',
    description: 'Spot the undefended piece. Board-vision drills that translate directly into wins.',
    category: 'tactics',
    topic: 'Visualization',
    lesson_number: 5,
    is_free: true,
    preview_count: 0,
    sort_order: 5,
  });
  await clearPack(id);
  const items = [
    [0,
     '4k3/8/2n5/8/3Q4/8/8/4K3 b - - 0 1',
     'Black to move.',
     'Is the white queen safe?',
     [
       { text: 'Yes — the knight on c6 is too far from the queen.', correct: false },
       { text: 'No — Black plays Nxd4 and wins the queen for free.', correct: true },
       { text: 'Yes — the white king defends d4.', correct: false },
       { text: 'No — but only after a long combination.', correct: false },
     ],
     'Knights jump in L-shapes. From c6 the knight reaches d4 in one move (c6 → d4 is a 1-file, 2-rank shift). The queen has no defender. Always count: how many enemy pieces attack mine, how many of mine defend.'],
    [1,
     'r1bqkbnr/ppp2ppp/2n5/3pp3/4P3/3P1N2/PPP2PPP/RNBQKB1R w KQkq - 0 1',
     'White to move.',
     'Can White win the e5 pawn cleanly with Nxe5?',
     [
       { text: 'Yes — Nxe5 just wins a pawn.', correct: false },
       { text: 'No — Black recaptures with Nxe5 and material is even.', correct: true },
       { text: 'No — the e5 pawn is defended by the queen.', correct: false },
       { text: 'Yes — but only if Black has no developed pieces.', correct: false },
     ],
     'The e5 pawn is defended once (by the c6 knight) and attacked once (by the f3 knight). Equal attackers and defenders means the capture trades a knight for a pawn + knight = even. No free pawn.'],
    [2,
     'r1bqk2r/ppp2ppp/2n2n2/3pp3/1bP1P3/2N2N2/PP1P1PPP/R1BQKB1R w KQkq - 0 1',
     'White to move.',
     'Black\'s bishop on b4 — what should White do about it?',
     [
       { text: 'Capture it: Nxb4 wins a piece.', correct: false },
       { text: 'Play a3 to attack it — Black must retreat or trade.', correct: true },
       { text: 'Ignore it; the bishop is harmless.', correct: false },
       { text: 'Play b3 to attack it.', correct: false },
     ],
     'a3 is the standard "kick" — the pawn attacks the bishop, forcing it to retreat (Be7, Ba5) or trade (Bxc3+). The bishop isn\'t hanging right now (it\'s defended by squares to retreat to), but a3 wins time. b3 doesn\'t attack b4.'],
  ];
  let n = 0;
  for (const [pos, fen, prompt, q, opts, exp] of items) {
    if (await insertMc(id, pos, fen, prompt, q, opts, exp)) n++;
  }
  console.log(`  ${n}/${items.length} inserted`);
}

// ─────────────────────────────────────────────────────────────────────
// Pins & Skewers — 2 verified moves (new pack)
// ─────────────────────────────────────────────────────────────────────
console.log('\n→ Pins & Skewers (new pack)');
{
  const id = await ensurePack({
    slug: 'pins-skewers',
    name: 'Pins & Skewers',
    description: 'Win material by lining up enemy pieces and shooting through.',
    category: 'tactics',
    topic: 'Tactics',
    lesson_number: 14,
    is_free: false,
    preview_count: 1,
    sort_order: 6,
  });
  await clearPack(id);
  const list = [
    ['r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1', 'c1g5',
      'White to move. Set up a winning pin.',
      'Bg5 pins Black\'s f6 knight against the d8 queen. The knight cannot move without losing the queen, so White will follow up by piling pieces onto f6 (Nd5, h3-h6 ideas, etc.) to win the pinned piece.'],
    ['q6k/7p/8/8/8/8/8/3R2K1 w - - 0 1', 'd1d8',
      'White to move. Win the queen with a skewer.',
      'Rd8+ skewers the king on h8 to the queen on a8 along the 8th rank. The king has to step out of the way (Kg7 — h7 is blocked by its own pawn), and Rxa8 wins the queen.'],
  ];
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    if (await insertMove(id, i, list[i][0], list[i][1], list[i][2], list[i][3])) n++;
  }
  console.log(`  ${n}/${list.length} inserted`);
}

console.log('\n✓ Seed complete.');
