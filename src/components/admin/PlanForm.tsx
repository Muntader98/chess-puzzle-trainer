interface Plan {
  id?: string; name?: string; description?: string | null; price_cents?: number;
  currency?: string; interval?: string; stripe_price_id?: string | null;
  is_active?: boolean; sort_order?: number; features?: string[];
}

interface Props {
  action: (formData: FormData) => Promise<void>;
  plan?: Plan;
  isNew?: boolean;
  submitLabel?: string;
}

export default function PlanForm({ action, plan, isNew, submitLabel = 'Save plan' }: Props) {
  const p = plan ?? {};
  return (
    <form action={action} className="bg-white p-6 rounded-2xl border border-ink/10 space-y-4 max-w-2xl">
      {isNew && <Field label="Plan ID (e.g. monthly, annual — lowercase, no spaces)" name="id" required defaultValue="" />}
      <Field label="Display name" name="name" defaultValue={p.name ?? ''} required />
      <Textarea label="Description" name="description" defaultValue={p.description ?? ''} />

      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Price (USD or selected currency)" name="price" type="number" step="0.01" defaultValue={(((p.price_cents ?? 0) / 100) || 0).toString()} required />
        <Field label="Currency" name="currency" defaultValue={p.currency ?? 'usd'} />
        <Select label="Interval" name="interval" defaultValue={p.interval ?? 'month'}
          options={[['month','Monthly'],['year','Annual'],['one_time','One-time']]} />
      </div>

      <Field label="Stripe price ID" name="stripe_price_id" defaultValue={p.stripe_price_id ?? ''} placeholder="price_1Abc… (paste from Stripe dashboard)" />
      <Textarea label="Features (one per line)" name="features" defaultValue={(p.features ?? []).join('\n')} />

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Sort order" name="sort_order" type="number" defaultValue={(p.sort_order ?? 0).toString()} />
        <Toggle label="Active (shown on /pricing)" name="is_active" defaultChecked={p.is_active ?? true} />
      </div>

      <button className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 px-5 rounded-xl transition">{submitLabel}</button>
    </form>
  );
}

function Field({ label, name, type = 'text', step, defaultValue = '', required, placeholder }:
  { label: string; name: string; type?: string; step?: string; defaultValue?: string; required?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <input type={type} step={step} name={name} defaultValue={defaultValue} required={required} placeholder={placeholder}
        className="w-full px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}
function Textarea({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <textarea name={name} defaultValue={defaultValue} rows={3}
        className="w-full px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition" />
    </label>
  );
}
function Select({ label, name, defaultValue, options }: { label: string; name: string; defaultValue: string; options: [string, string][] }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <select name={name} defaultValue={defaultValue}
        className="w-full px-3 py-2 rounded-xl border-2 border-ink/10 bg-white focus:border-forest-700 focus:outline-none transition">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
function Toggle({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 mt-7">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="w-4 h-4" />
      <span className="text-sm font-medium">{label}</span>
    </label>
  );
}
