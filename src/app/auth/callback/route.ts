import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

// Supabase emails redirect users to this route with ?code=… on success.
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get('code');
  // Default landing for signup confirmation links is /welcome.
  // For other flows (password reset, etc.) callers can override via ?next=
  const next = searchParams.get('next') || '/welcome';

  if (code) {
    const supabase = createSupabaseServerClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
