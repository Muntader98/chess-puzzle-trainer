'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const CATEGORIES = ['tactics', 'endgames', 'openings'];

export default function PackFilters({ topics }: { topics: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const activeCat = params.get('category');
  const activeTopic = params.get('topic');

  const setParam = (key: string, value: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value); else sp.delete(key);
    router.push(`${path}?${sp.toString()}`);
  };

  return (
    <section className="px-6 max-w-6xl mx-auto mb-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-mute font-medium mr-1">Category:</span>
        <Pill active={!activeCat} onClick={() => setParam('category', null)}>All</Pill>
        {CATEGORIES.map(c => (
          <Pill key={c} active={activeCat === c} onClick={() => setParam('category', c)}>
            <span className="capitalize">{c}</span>
          </Pill>
        ))}
        {topics.length > 0 && (
          <>
            <span className="text-mute font-medium ml-4 mr-1">Topic:</span>
            <Pill active={!activeTopic} onClick={() => setParam('topic', null)}>All</Pill>
            {topics.map(t => (
              <Pill key={t} active={activeTopic === t} onClick={() => setParam('topic', t)}>{t}</Pill>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`px-4 py-2 rounded-full font-medium transition ${active ? 'bg-forest-700 text-white' : 'bg-white border border-ink/10 hover:border-forest-700'}`}>
      {children}
    </button>
  );
}
