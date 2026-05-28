'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

function fields(fd: FormData) {
  const featuresRaw = fd.get('features')?.toString() || '';
  const features = featuresRaw.split('\n').map(s => s.trim()).filter(Boolean);
  return {
    name: fd.get('name')!.toString(),
    description: fd.get('description')?.toString() || '',
    price_cents: Math.round(Number(fd.get('price') || 0) * 100),
    currency: (fd.get('currency')?.toString() || 'usd').toLowerCase(),
    interval: fd.get('interval')?.toString() || 'month',
    stripe_price_id: fd.get('stripe_price_id')?.toString() || null,
    is_active: fd.get('is_active') === 'on',
    sort_order: Number(fd.get('sort_order') || 0),
    features,
  };
}

export async function createPlan(fd: FormData) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const id = (fd.get('id')?.toString() || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!id) throw new Error('id_required');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('plans').insert({ id, ...fields(fd) });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/plans');
  revalidatePath('/pricing');
  redirect('/admin/plans');
}

export async function updatePlan(id: string, fd: FormData) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('plans').update(fields(fd)).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/plans');
  revalidatePath('/pricing');
}

export async function deletePlan(id: string) {
  const r = await requireAdmin(); if (!r.ok) throw new Error('forbidden');
  const svc = createSupabaseServiceClient();
  const { error } = await svc.from('plans').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/plans');
  revalidatePath('/pricing');
  redirect('/admin/plans');
}
