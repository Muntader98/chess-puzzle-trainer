import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const r = await requireAdmin();
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 403 });

  const svc = createSupabaseServiceClient();
  const { data } = await svc
    .from('attempts')
    .select('id, user_id, puzzle_id, pack_id, is_correct, used_show_answer, ms_to_solve, attempted_move, created_at, puzzles(prompt, packs(name)), profiles:user_id(email)')
    .order('created_at', { ascending: false })
    .limit(50000);

  const rows = (data ?? []) as any[];
  const header = ['id','created_at','user_email','pack','puzzle','is_correct','used_show_answer','ms_to_solve','attempted_move'];
  const escape = (v: any) => {
    if (v == null) return '';
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const lines = [header.join(',')];
  for (const a of rows) {
    lines.push([
      a.id, a.created_at,
      a.profiles?.email ?? a.user_id,
      a.puzzles?.packs?.name ?? '',
      a.puzzles?.prompt ?? '',
      a.is_correct, a.used_show_answer, a.ms_to_solve ?? '', a.attempted_move ?? '',
    ].map(escape).join(','));
  }

  return new NextResponse(lines.join('\n'), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="attempts-${new Date().toISOString().slice(0,10)}.csv"`,
    },
  });
}
