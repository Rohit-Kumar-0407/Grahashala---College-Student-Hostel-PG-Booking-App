import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';

type OwnerProperty = { id: string; name?: string; status?: string; type?: string; category?: string };

export function OwnerPropertiesPage() {
  const q = useQuery({ queryKey: ['owner-properties'], queryFn: () => api.get<{ data: OwnerProperty[] }>('/owner/properties', { auth: true }) });
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My properties</h1>
        <Link to="/owner/properties/new" className="rounded bg-[hsl(var(--primary))] px-4 py-2 text-sm text-white">Add property</Link>
      </div>
      <div className="mt-6 space-y-3">
        {q.data?.data?.map((p) => (
          <div key={p.id} className="rounded border bg-white p-4 text-sm">
            <div className="font-medium">{p.name || 'Untitled draft'}</div>
            <div className="text-[hsl(var(--muted))]">{p.status} · {p.type || 'type?'} · {p.category || 'category?'}</div>
          </div>
        ))}
        {q.data?.data?.length === 0 && <p className="text-sm text-[hsl(var(--muted))]">No properties yet.</p>}
      </div>
    </main>
  );
}