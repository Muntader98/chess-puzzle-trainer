import { createSupabaseServerClient } from './supabase/server';

export async function getCurrentUser() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id, email, display_name, is_admin')
    .eq('id', user.id)
    .maybeSingle();
  return data;
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

export async function requireAdmin() {
  const profile = await getCurrentProfile();
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, reason: 'unauthenticated' };
  const isAdmin = profile?.is_admin || isAdminEmail(user.email);
  if (!isAdmin) return { ok: false as const, reason: 'forbidden' };
  return { ok: true as const, user, profile };
}

export async function getActiveSubscription() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .in('status', ['active', 'trialing'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}
