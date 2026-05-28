import PlanForm from '@/components/admin/PlanForm';
import { createPlan } from '../actions';

export default function NewPlan() {
  return (
    <>
      <h2 className="font-display font-semibold text-2xl mb-4">New plan</h2>
      <PlanForm action={createPlan} isNew submitLabel="Create plan" />
    </>
  );
}
