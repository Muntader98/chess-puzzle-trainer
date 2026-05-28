import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

// Stripe Checkout creator. Stays a stub until STRIPE_SECRET_KEY is set.
// When wired, this will:
//   1. Look up plan by id, get stripe_price_id
//   2. Create or fetch Stripe customer for this user
//   3. Create a Checkout Session in subscription mode
//   4. Return { url } for the browser to redirect to
//
// On success Stripe will hit /api/stripe-webhook to mark the subscription active.

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const { plan_id } = await req.json();
  const { data: plan } = await supabase.from('plans').select('*').eq('id', plan_id).maybeSingle();
  if (!plan) return NextResponse.json({ error: 'plan_not_found' }, { status: 404 });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || !plan.stripe_price_id) {
    return NextResponse.json({
      error: 'stripe_not_configured',
      message: 'Stripe is not wired yet. Set STRIPE_SECRET_KEY and a stripe_price_id on this plan to enable checkout.',
    }, { status: 503 });
  }

  // ── When ready, replace the block above with real Stripe integration. ──
  // import Stripe from 'stripe';
  // const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' });
  // const origin = req.headers.get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL;
  // const session = await stripe.checkout.sessions.create({
  //   mode: 'subscription',
  //   line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
  //   success_url: `${origin}/account?subscribed=1`,
  //   cancel_url:  `${origin}/pricing?canceled=1`,
  //   customer_email: user.email,
  //   client_reference_id: user.id,
  //   metadata: { user_id: user.id, plan_id: plan.id },
  // });
  // return NextResponse.json({ url: session.url });

  return NextResponse.json({ error: 'stripe_not_configured' }, { status: 503 });
}
