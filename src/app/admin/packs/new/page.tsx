import PackForm from '@/components/admin/PackForm';
import { createPack } from '../actions';

export default function NewPackPage() {
  return (
    <>
      <h2 className="font-display font-semibold text-2xl mb-4">New pack</h2>
      <PackForm action={createPack} />
    </>
  );
}
