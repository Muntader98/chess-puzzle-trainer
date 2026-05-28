'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

interface PackFields {
  slug?: string;
  name: string;
  description?: string;
  category: string;
  topic?: string;
  lesson_number?: number | null;
  is_free: boolean;
  preview_count: number;
  youtube_id?: string;
  cover_image_url?: string;
  sort_order: number;
  is_published: boolean;
}

function fieldsFromForm(fd: FormData): PackFields {
  const lesson = fd.get('lesson_number')?.toString().trim();
  return {
    slug: fd.get('slug')?.toString().trim() || undefined,
    name: fd.get('name')!.toString(),
    description: fd.get('description')?.toString() || undefined,
    category: (fd.get('category')?.toString() || 'tactics'),
    topic: fd.get('topic')?.toString() || undefined,
    lesson_number: lesson ? Number(lesson) : null,
    is_free: fd.get('is_free') === 'on',
    preview_count: Number(fd.get('preview_count') || 0),
    youtube_id: fd.get('youtube_id')?.toString() || undefined,
    cover_image_url: fd.get('cover_image_url')?.toString() || undefined,
    sort_order: Number(fd.get('sort_order') || 0),
    is_published: fd.get('is_published') === 'on',
  };
}

export async function createPack(fd: FormData) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const f = fieldsFromForm(fd);
  const slug = f.slug || slugify(f.name);
  const svc = createSupabaseServiceClient();
  const { data, error } = await svc.from('packs').insert({ ...f, slug }).select('id').single();
  if (error) throw new Error(error.message);
  revalidatePath('/admin/packs');
  revalidatePath('/');
  redirect(`/admin/packs/${data.id}`);
}

export async function updatePack(id: string, fd: FormData) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const f = fieldsFromForm(fd);
  const svc = createSupabaseServiceClient();
  const update: any = { ...f };
  if (!update.slug) delete update.slug;
  const { error } = await svc.from('packs').update(update).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/packs');
  revalidatePath(`/admin/packs/${id}`);
  revalidatePath('/');
}

export async function deletePack(id: string) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('packs').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/packs');
  revalidatePath('/');
  redirect('/admin/packs');
}

export async function createPuzzle(packId: string, fd: FormData) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const type = fd.get('type')!.toString();
  const fen = fd.get('fen')!.toString();
  const prompt = fd.get('prompt')?.toString() || null;
  const explanation = fd.get('explanation')?.toString() || null;
  const position = Number(fd.get('position') || 0);

  const row: any = { pack_id: packId, type, fen, prompt, explanation, position };
  if (type === 'move') {
    row.solution_uci = fd.get('solution_uci')?.toString() || null;
    row.solution_san = fd.get('solution_san')?.toString() || null;
  } else if (type === 'mc') {
    row.question = fd.get('question')?.toString() || null;
    const options: { text: string; correct: boolean }[] = [];
    for (let i = 0; i < 6; i++) {
      const text = fd.get(`opt_text_${i}`)?.toString();
      if (!text) continue;
      options.push({ text, correct: fd.get(`opt_correct_${i}`) === 'on' || fd.get('correct_idx')?.toString() === String(i) });
    }
    row.options = options;
  }

  const { error } = await svc.from('puzzles').insert(row);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/packs/${packId}`);
  revalidatePath('/');
}

export async function deletePuzzle(packId: string, puzzleId: string) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('puzzles').delete().eq('id', puzzleId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/packs/${packId}`);
}

export async function reorderPuzzle(packId: string, puzzleId: string, position: number) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('puzzles').update({ position }).eq('id', puzzleId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/packs/${packId}`);
}
