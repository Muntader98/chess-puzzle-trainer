'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Chess } from 'chess.js';
import Link from 'next/link';
import type { Pack, Puzzle, MCOption } from '@/lib/types';

// react-chessboard is client-only (uses window).
const Chessboard = dynamic(() => import('react-chessboard').then(m => m.Chessboard), { ssr: false });

interface Props { pack: Pack; puzzles: Puzzle[]; isSubscribed: boolean }

interface Stats {
  attempted: Set<string>;        // puzzle ids first-attempt counted
  correct: Set<string>;          // first-attempt correct
  mistakes: Map<string, Puzzle>; // puzzles to review
  startedAt: number;
}

export default function PuzzlePlayer({ pack, puzzles, isSubscribed }: Props) {
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<Puzzle[]>([]);
  const [statsTick, setStatsTick] = useState(0); // re-render trigger
  const statsRef = useRef<Stats>({
    attempted: new Set(), correct: new Set(), mistakes: new Map(), startedAt: Date.now(),
  });
  const [now, setNow] = useState(Date.now());
  const puzzleStartRef = useRef<number>(Date.now());
  const [hadMistake, setHadMistake] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | 'revealed' | null>(null);
  const [revealedFen, setRevealedFen] = useState<string | null>(null);
  const [chosenMC, setChosenMC] = useState<number | null>(null);

  const list = reviewMode ? reviewQueue : puzzles;
  const puzzle = list[idx];

  // ─── Timer ────────────────────────────────────────────────
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  // ─── Reset feedback on puzzle change ──────────────────────
  useEffect(() => {
    setFeedback(null);
    setHadMistake(false);
    setRevealedFen(null);
    setChosenMC(null);
    puzzleStartRef.current = Date.now();
  }, [idx, reviewMode]);

  if (!puzzle) {
    return (
      <PackComplete
        pack={pack}
        stats={statsRef.current}
        elapsed={Math.floor((Date.now() - statsRef.current.startedAt) / 1000)}
        onReview={() => {
          if (statsRef.current.mistakes.size === 0) return;
          const queue = Array.from(statsRef.current.mistakes.values());
          setReviewQueue(queue);
          setReviewMode(true);
          statsRef.current = { attempted: new Set(), correct: new Set(), mistakes: new Map(), startedAt: Date.now() };
          setStatsTick(t => t + 1);
          setIdx(0);
          setDone(false);
        }}
      />
    );
  }

  const sideToMove = useMemo(() => {
    try { return new Chess(puzzle.fen).turn() === 'w' ? 'White' : 'Black'; } catch { return 'White'; }
  }, [puzzle.fen]);

  const elapsed = Math.floor((now - statsRef.current.startedAt) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = (elapsed % 60).toString().padStart(2, '0');

  // ─── Submit attempt to server (fire-and-forget) ───────────
  async function logAttempt(isCorrect: boolean, usedShow: boolean, attemptedMove?: string) {
    const ms = Date.now() - puzzleStartRef.current;
    try {
      await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          puzzle_id: puzzle.id, pack_id: pack.id, is_correct: isCorrect,
          used_show_answer: usedShow, ms_to_solve: ms, attempted_move: attemptedMove ?? null,
        }),
      });
    } catch { /* swallow */ }
  }

  function recordOutcome(opts: { firstTry: boolean; correct: boolean; revealed: boolean }) {
    const s = statsRef.current;
    if (!s.attempted.has(puzzle.id)) {
      s.attempted.add(puzzle.id);
      if (opts.firstTry && opts.correct) s.correct.add(puzzle.id);
      else s.mistakes.set(puzzle.id, puzzle);
    }
    setStatsTick(t => t + 1);
  }

  // ─── Move-puzzle drop handler ─────────────────────────────
  function onPieceDrop(from: string, to: string, piece: string): boolean {
    if (puzzle.type !== 'move') return false;
    const game = new Chess(puzzle.fen);
    const turn = game.turn();
    if ((turn === 'w' && piece[0] === 'b') || (turn === 'b' && piece[0] === 'w')) return false;
    let move: any = null;
    try { move = game.move({ from, to, promotion: 'q' }); } catch { return false; }
    if (!move) return false;
    const attempted = (from + to + (move.promotion ?? '')).toLowerCase();
    const expected = (puzzle.solution_uci || '').toLowerCase();
    const expectedBase = expected.replace(/[a-z]?$/i, m => m); // keep promo
    const ok = attempted === expected || (attempted.length === 4 && expected.length === 5 && attempted === expected.slice(0, 4))
            || (attempted.length === 5 && expected.length === 4 && attempted.slice(0, 4) === expected)
            || attempted === expectedBase;
    if (ok) {
      setFeedback('correct');
      const firstTry = !hadMistake;
      recordOutcome({ firstTry, correct: true, revealed: false });
      logAttempt(true, false, attempted);
      setRevealedFen(game.fen());
      return true;
    }
    setFeedback('wrong');
    setHadMistake(true);
    logAttempt(false, false, attempted);
    return false;
  }

  // ─── MC click handler ─────────────────────────────────────
  function onPickMC(i: number) {
    if (puzzle.type !== 'mc' || feedback === 'correct' || feedback === 'revealed') return;
    if (chosenMC !== null) return;
    setChosenMC(i);
    const opt = (puzzle.options as MCOption[])[i];
    if (opt.correct) {
      setFeedback('correct');
      recordOutcome({ firstTry: !hadMistake, correct: true, revealed: false });
      logAttempt(true, false, `mc:${i}`);
    } else {
      setFeedback('wrong');
      setHadMistake(true);
      recordOutcome({ firstTry: false, correct: false, revealed: false });
      logAttempt(false, false, `mc:${i}`);
    }
  }

  function onRetry() {
    setFeedback(null);
    setRevealedFen(null);
    setChosenMC(null);
  }

  function onShowAnswer() {
    setHadMistake(true);
    if (puzzle.type === 'move' && puzzle.solution_uci) {
      const game = new Chess(puzzle.fen);
      const from = puzzle.solution_uci.slice(0, 2);
      const to = puzzle.solution_uci.slice(2, 4);
      const promo = puzzle.solution_uci.slice(4) || 'q';
      try { game.move({ from, to, promotion: promo as any }); setRevealedFen(game.fen()); } catch { /* ignore */ }
    } else if (puzzle.type === 'mc' && puzzle.options) {
      const correct = (puzzle.options as MCOption[]).findIndex(o => o.correct);
      setChosenMC(correct);
    }
    setFeedback('revealed');
    recordOutcome({ firstTry: false, correct: false, revealed: true });
    logAttempt(false, true);
  }

  function onNext() {
    if (idx + 1 >= list.length) setDone(true);
    setIdx(i => i + 1);
  }

  const progressDone = statsRef.current.attempted.size;
  const progressPct = (progressDone / list.length) * 100;

  return (
    <section className="max-w-4xl mx-auto px-6 py-6">
      <div className="flex items-center justify-between mb-6">
        <Link href="/" className="text-mute hover:text-ink transition flex items-center gap-1.5 text-sm font-medium py-2 px-3 -mx-3 rounded-lg hover:bg-ink/5">← Back to packs</Link>
        <div className="text-sm text-mute">Puzzle <span className="font-bold text-ink">{idx + 1}</span> of {list.length}</div>
        <div className="text-sm text-mute">⏱ {minutes}:{seconds}</div>
      </div>

      <h1 className="font-display font-bold text-3xl mb-1">{pack.name}{reviewMode ? ' (Review)' : ''}</h1>
      <p className="text-mute text-sm mb-6">{pack.lesson_number != null ? `Lesson ${pack.lesson_number} · ` : ''}{pack.topic ?? pack.category}</p>

      {pack.youtube_id && !reviewMode && idx === 0 && (
        <div className="mb-6 aspect-video rounded-2xl overflow-hidden border border-ink/10 max-w-2xl">
          <iframe className="w-full h-full" src={`https://www.youtube.com/embed/${pack.youtube_id}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <div className="board-container bg-white p-3 rounded-2xl border border-ink/10 shadow-sm">
            <Chessboard
              position={revealedFen ?? puzzle.fen}
              boardOrientation={sideToMove === 'White' ? 'white' : 'black'}
              arePiecesDraggable={puzzle.type === 'move' && feedback !== 'correct' && feedback !== 'revealed'}
              onPieceDrop={onPieceDrop}
              customBoardStyle={{ borderRadius: '8px', boxShadow: 'none' }}
              customDarkSquareStyle={{ backgroundColor: '#b58863' }}
              customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
            />
          </div>

          {puzzle.type === 'mc' && puzzle.options && (
            <div className="mt-6 space-y-2">
              {(puzzle.options as MCOption[]).map((opt, i) => {
                const showAsCorrect = (feedback === 'correct' || feedback === 'revealed' || feedback === 'wrong') && opt.correct;
                const showAsIncorrect = chosenMC === i && !opt.correct;
                const cls = showAsCorrect ? 'mc-option correct'
                          : showAsIncorrect ? 'mc-option incorrect'
                          : 'mc-option';
                return (
                  <button key={i} disabled={chosenMC !== null} onClick={() => onPickMC(i)}
                    className={`${cls} w-full text-left px-4 py-3.5 rounded-xl border-2 border-ink/10 bg-white font-medium hover:shadow-sm`}>
                    <span className="font-display font-bold text-mute mr-3">{String.fromCharCode(65 + i)}.</span>
                    {opt.text}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white p-6 rounded-2xl border border-ink/10 lg:sticky lg:top-24">
            <p className="text-xs text-forest-700 font-medium uppercase tracking-widest mb-2">{sideToMove} to move</p>
            <h3 className="font-display font-semibold text-xl mb-4">
              {puzzle.type === 'mc' ? (puzzle.question || puzzle.prompt || 'Answer the question.') : (puzzle.prompt || 'Find the best move.')}
            </h3>

            {feedback && (
              <div className="mb-4">
                <div className={
                  'px-4 py-3 rounded-xl font-semibold text-center ' +
                  (feedback === 'correct' ? 'bg-forest-700/10 text-forest-800 pulse-correct'
                  : feedback === 'wrong'   ? 'bg-danger/10 text-danger pulse-wrong'
                  : 'bg-wood/10 text-wood')
                }>
                  {feedback === 'correct' ? '✓ Correct!' : feedback === 'wrong' ? '✗ Not quite — try again, or "Show answer".' : 'Answer revealed'}
                </div>
                {(feedback === 'correct' || feedback === 'revealed') && puzzle.explanation && (
                  <p className="mt-3 text-sm text-mute leading-relaxed">{puzzle.explanation}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              {feedback === 'wrong' && (
                <button onClick={onRetry} className="w-full bg-white border-2 border-ink/10 hover:border-forest-700 hover:bg-forest-700/5 font-semibold py-2.5 rounded-xl transition">Retry</button>
              )}
              {feedback !== 'correct' && feedback !== 'revealed' && (
                <button onClick={onShowAnswer} className="w-full bg-white border-2 border-ink/10 hover:border-wood text-ink font-semibold py-2.5 rounded-xl transition">Show answer</button>
              )}
              {(feedback === 'correct' || feedback === 'revealed') && (
                <button onClick={onNext} className="w-full bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 rounded-xl transition">Next puzzle →</button>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-ink/10">
              <div className="flex justify-between text-xs text-mute mb-2">
                <span>Pack progress</span>
                <span>{progressDone} / {list.length}</span>
              </div>
              <div className="h-2 bg-ink/5 rounded-full overflow-hidden">
                <div className="h-full bg-forest-700 transition-all duration-500" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            {!isSubscribed && !pack.is_free && pack.preview_count > 0 && idx + 1 >= pack.preview_count && (
              <div className="mt-6 pt-6 border-t border-ink/10 text-center">
                <p className="text-sm text-mute mb-3">You've finished the free preview.</p>
                <Link href="/pricing" className="inline-block bg-wood hover:bg-wood/80 text-white font-semibold py-2 px-4 rounded-xl transition">
                  Unlock the rest →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function PackComplete({ pack, stats, elapsed, onReview }: { pack: Pack; stats: Stats; elapsed: number; onReview: () => void }) {
  const total = stats.attempted.size;
  const correct = stats.correct.size;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const m = Math.floor(elapsed / 60);
  const s = (elapsed % 60).toString().padStart(2, '0');
  const missed = stats.mistakes.size;

  return (
    <section className="max-w-2xl mx-auto px-6 py-20 text-center">
      <div className="text-6xl mb-6">🏆</div>
      <h1 className="font-display font-bold text-4xl mb-4">Pack complete.</h1>
      <p className="text-mute text-lg mb-8">You finished {pack.name}. Here's how you did:</p>
      <div className="grid grid-cols-3 gap-4 mb-10 max-w-md mx-auto">
        <Stat label="Correct" value={`${correct}/${total}`} accent />
        <Stat label="Accuracy" value={`${accuracy}%`} />
        <Stat label="Time" value={`${m}:${s}`} />
      </div>
      {missed > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-ink/10 mb-6 text-left max-w-md mx-auto">
          <p className="font-display font-semibold text-lg mb-2">📌 You missed {missed} {missed === 1 ? 'puzzle' : 'puzzles'}.</p>
          <p className="text-mute text-sm mb-4">They've been added to your <strong>Review Mistakes</strong> list. Want to retry them now?</p>
          <button onClick={onReview} className="w-full bg-wood hover:bg-wood/80 text-white font-semibold py-2.5 rounded-xl transition">Review mistakes →</button>
        </div>
      )}
      <Link href="/" className="text-mute hover:text-ink underline-offset-2 hover:underline">← Back to packs</Link>
    </section>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-ink/10">
      <div className={`font-display font-bold text-3xl ${accent ? 'text-forest-700' : ''}`}>{value}</div>
      <div className="text-mute text-sm mt-1">{label}</div>
    </div>
  );
}
