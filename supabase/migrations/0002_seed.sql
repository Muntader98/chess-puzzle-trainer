-- Seed data — sample plans + sample packs/puzzles. Safe to re-run.
insert into public.plans (id, name, description, price_cents, currency, interval, sort_order, features) values
  ('monthly', 'Monthly', 'Full access, billed monthly', 999, 'usd', 'month', 1, '["All puzzle packs","New packs as they release","Progress tracking"]'::jsonb),
  ('annual',  'Annual',  'Full access, billed annually (2 months free)', 9900, 'usd', 'year', 2, '["All puzzle packs","New packs as they release","Progress tracking","Save 17%"]'::jsonb)
on conflict (id) do nothing;

-- Sample free pack
insert into public.packs (slug, name, description, category, topic, lesson_number, is_free, sort_order)
values ('mate-in-1', 'Mate in 1', 'Find checkmate in a single move. Sharpens pattern recognition.', 'tactics', 'Tactics', 12, true, 1)
on conflict (slug) do nothing;

insert into public.packs (slug, name, description, category, topic, lesson_number, is_free, sort_order, youtube_id)
values ('piece-safety', 'Piece Safety', 'Multiple-choice questions about which pieces are safe.', 'tactics', 'Visualization', 8, true, 2, 'dQw4w9WgXcQ')
on conflict (slug) do nothing;

-- Sample premium packs
insert into public.packs (slug, name, description, category, topic, lesson_number, is_free, preview_count, sort_order)
values ('forks', 'Knight Forks', 'The knight''s most lethal trick: attacking two pieces at once.', 'tactics', 'Tactics', 18, false, 1, 3)
on conflict (slug) do nothing;

insert into public.packs (slug, name, description, category, topic, lesson_number, is_free, preview_count, sort_order)
values ('rook-endings', 'Rook Endgames Basics', 'Lucena, Philidor, and the rook-pawn fundamentals every player must know.', 'endgames', 'Endgames', 24, false, 0, 4)
on conflict (slug) do nothing;

-- Sample puzzles for "Mate in 1"
with p as (select id from public.packs where slug = 'mate-in-1')
insert into public.puzzles (pack_id, position, type, fen, prompt, solution_uci, explanation)
select p.id, vals.position, 'move', vals.fen, vals.prompt, vals.solution_uci, vals.explanation from p,
(values
  (0, '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', 'White to move. Find the mate in 1.', 'a1a8',
   'Ra8# delivers checkmate. The black king has no escape — the f7, g7, and h7 squares are all blocked by its own pawns, and the rook covers the entire 8th rank.'),
  (1, '6k1/5ppp/8/8/8/8/8/Q6K w - - 0 1', 'White to move. Find the mate in 1.', 'a1a8',
   'Qa8# is mate. Same back-rank pattern — the queen controls the entire 8th rank, and the king''s own pawns block every escape square.'),
  (2, '6rk/6pn/8/6N1/8/8/8/7K w - - 0 1', 'White to move. Find the mate in 1.', 'g5f7',
   'Nf7# is a smothered mate. The knight delivers check, and Black''s king on h8 has nowhere to escape — its own rook, pawn, and knight cover every adjacent square.')
) as vals(position, fen, prompt, solution_uci, explanation)
on conflict do nothing;

-- Sample MC puzzles for "Piece Safety"
with p as (select id from public.packs where slug = 'piece-safety')
insert into public.puzzles (pack_id, position, type, fen, prompt, question, options, explanation)
select p.id, 0, 'mc',
  'r3k2r/pppq1ppp/2n5/2b1p3/2P1P3/2N2N2/PPP3PP/R1BQK2R b KQkq - 0 1',
  'Black to move.',
  'Is the bishop on c5 safe?',
  '[
    {"text":"Yes — it''s not attacked by anything.","correct":true},
    {"text":"No — the pawn on c4 attacks it.","correct":false},
    {"text":"No — the knight on f3 attacks it.","correct":false},
    {"text":"No — multiple white pieces attack c5.","correct":false}
  ]'::jsonb,
  'The bishop on c5 is not attacked. Pawns capture diagonally — the c4 pawn threatens b5 and d5, not c5. The knight on f3 covers d4 and e5, but not c5. The bishop is undefended but unattacked — safe for now.'
from p
on conflict do nothing;

with p as (select id from public.packs where slug = 'piece-safety')
insert into public.puzzles (pack_id, position, type, fen, prompt, question, options, explanation)
select p.id, 1, 'mc',
  'r3k2r/pp3ppp/2n2n2/q1pp4/3P4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 0 1',
  'Black to move.',
  'White just played d2-d4. What is Black''s best response?',
  '[
    {"text":"Capture: cxd4 — wins a pawn.","correct":false},
    {"text":"Capture: Nxd4 — develops the knight while taking the pawn.","correct":false},
    {"text":"Black should NOT capture — the d-pawn is defended and capturing loses material.","correct":true},
    {"text":"Black should ignore d4 and develop the bishop on f8.","correct":false}
  ]'::jsonb,
  'The d4 pawn is defended by the c3 knight. cxd4 → Nxd4, and Black has lost a piece. Nxd4 → Nxd4 cxd4, and Black has lost a knight for a pawn. The right move is to develop, not capture.'
from p
on conflict do nothing;
