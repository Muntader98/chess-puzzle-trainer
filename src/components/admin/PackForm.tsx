import type { Pack } from '@/lib/types';

interface Props {
  action: (formData: FormData) => Promise<void>;
  pack?: Partial<Pack>;
  submitLabel?: string;
}

export default function PackForm({ action, pack, submitLabel = 'Save pack' }: Props) {
  const p = pack ?? {};
  return (
    <form action={action} className="bg-white p-6 rounded-2xl border border-ink/10 space-y-4 max-w-2xl">
      <Field label="Name" name="name" defaultValue={p.name ?? ''} required />
      <Field label="Slug (optional — auto-generated)" name="slug" defaultValue={p.slug ?? ''} />
      <Textarea label="Description" name="description" defaultValue={p.description ?? ''} />

      <div className="grid sm:grid-cols-2 gap-4">
        <Select label="Category" name="category" defaultValue={p.category ?? 'tactics'}
          options={[['tactics','Tactics'],['endgames','Endgames'],['openings','Openings'],['other','Other']]} />
        <Field label="Topic (free-form)" name="topic" defaultValue={p.topic ?? ''} placeholder="Forks, Pins…" />
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Lesson #" name="lesson_number" type="number" defaultValue={p.lesson_number?.toString() ?? ''} />
        <Field label="Sort order" name="sort_order" type="number" defaultValue={(p.sort_order ?? 0).toString()} />
        <Field label="YouTube video ID" name="youtube_id" defaultValue={p.youtube_id ?? ''} placeholder="dQw4w9WgXcQ" />
      </div>

      <Field label="Cover image URL" name="cover_image_url" defaultValue={p.cover_image_url ?? ''} placeholder="https://…" />

      <div className="grid sm:grid-cols-2 gap-4">
        <Toggle label="Free pack (no subscription required)" name="is_free" defaultChecked={p.is_free ?? true} />
        <Field label="Preview count (premium only)" name="preview_count" type="number" defaultValue={(p.preview_count ?? 0).toString()} />
      </div>
      <Toggle label="Published" name="is_published" defaultChecked={p.is_published ?? true} />

      <div className="flex gap-3">
        <button className="bg-forest-700 hover:bg-forest-800 text-white font-semibold py-2.5 px-5 rounded-xl transition">{submitLabel}</button>
      </div>
    </form>
  );
}

function Field({ label, name, type = 'text', defaultValue = '', required, placeholder }:
  { label: string; name: string; type?: string; defaultValue?: string; required?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <input type={type} name={name} defaultValue={defaultValue} required={required} placeholder={placeholder}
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
