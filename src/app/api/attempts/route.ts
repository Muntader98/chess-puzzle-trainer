import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface Body {
  puzzle_id: string;
  pack_id: string;
  is_correct: boolean;
  used_show_answer?: boolean;
  ms_to_solve?: number;
  attempted_move?: string | null;
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const body = await req.json() as Body;
  const { puzzle_id, pack_id, is_correct, used_show_answer, ms_to_solve, attempted_move } = body;
  if (!puzzle_id || !pack_id || typeof is_correct !== 'boolean') {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  await supabase.from('attempts').insert({
    user_id: user.id, puzzle_id, pack_id, is_correct,
    used_show_answer: !!used_show_answer,
    ms_to_solve: ms_to_solve ?? null,
    attempted_move: attempted_move ?? null,
  });

  // Track / clear mistakes list.
  if (is_correct && !used_show_answer) {
    await supabase.from('mistakes').update({ resolved: true }).eq('user_id', user.id).eq('puzzle_id', puzzle_id);
  } else {
    await supabase.from('mistakes').upsert({ user_id: user.id, puzzle_id, resolved: false }, { onConflict: 'user_id,puzzle_id' });
  }

  return NextResponse.json({ ok: true });
}
