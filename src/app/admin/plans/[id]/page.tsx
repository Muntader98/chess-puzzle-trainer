import { notFound } from 'next/navigation';
import Link from 'next/link';
import PlanForm from '@/components/admin/PlanForm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updatePlan, deletePlan } from '../actions';

export const dynamic = 'force-dynamic';

export default async function EditPlan({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();
  const { data: plan } = await supabase.from('plans').select('*').eq('id', params.id).maybeSingle();
  if (!plan) notFound();

  const update = updatePlan.bind(null, plan.id);
  const del = deletePlan.bind(null, plan.id);

  return (
    <>
      <Link href="/admin/plans" className="text-mute hover:text-ink text-sm">← All plans</Link>
      <h2 className="font-display font-semibold text-2xl mt-2 mb-4">Edit: {plan.name}</h2>
      <PlanForm action={update} plan={plan} submitLabel="Save changes" />
      <form action={del} className="mt-3 max-w-2xl">
        <button className="text-danger hover:underline-offset-2 hover:underline text-sm">Delete plan</button>
      </form>
    </>
  );
}
