import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

// Stripe webhook handler. Stays a stub until STRIPE_WEBHOOK_SECRET is set.
//
// Wire-up checklist (do once Stripe is created):
//   1. Add STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET in env
//   2. In Stripe Dashboard → Webhooks, add endpoint: <SITE>/api/stripe-webhook
//   3. Subscribe to: checkout.session.completed, customer.subscription.updated,
//      customer.subscription.deleted, invoice.payment_failed
//   4. Replace the stubbed branches below with real handlers — they should
//      upsert into public.subscriptions using the service-role client.

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'webhook_not_configured' }, { status: 503 });

  const sig = req.headers.get('stripe-signature');
  const body = await req.text();
  if (!sig) return NextResponse.json({ error: 'missing_signature' }, { status: 400 });

  // ── Real implementation: ──
  // import Stripe from 'stripe';
  // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });
  // let event: Stripe.Event;
  // try { event = stripe.webhooks.constructEvent(body, sig, secret); }
  // catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
  //
  // const svc = createSupabaseServiceClient();
  // switch (event.type) {
  //   case 'checkout.session.completed': {
  //     const s = event.data.object as Stripe.Checkout.Session;
  //     const userId = s.metadata?.user_id;
  //     const planId = s.metadata?.plan_id;
  //     if (userId && planId) {
  //       await svc.from('subscriptions').upsert({
  //         user_id: userId, plan_id: planId, status: 'active',
  //         stripe_customer_id: s.customer as string,
  //         stripe_subscription_id: s.subscription as string,
  //       }, { onConflict: 'stripe_subscription_id' });
  //     }
  //     break;
  //   }
  //   case 'customer.subscription.updated':
  //   case 'customer.subscription.deleted': {
  //     const sub = event.data.object as Stripe.Subscription;
  //     await svc.from('subscriptions').update({
  //       status: sub.status,
  //       cancel_at_period_end: sub.cancel_at_period_end,
  //       current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
  //     }).eq('stripe_subscription_id', sub.id);
  //     break;
  //   }
  // }

  // Reference the service client so the import doesn't get tree-shaken.
  void createSupabaseServiceClient;

  return NextResponse.json({ received: true });
}
