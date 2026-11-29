import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api.js';
import { useAuthStore } from '@/features/auth/authStore.js';

export function SearchPage() {
  const [sp, setSp] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const [q, setQ] = useState(Object.fromEntries(sp.entries()));
  const query = useQuery({ queryKey: ['search', Object.fromEntries(sp.entries())], queryFn: () => api.get(`/properties?${sp.toString()}`) });

  function update(key, value) {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value); else next.delete(key);
    setSp(next); setQ(Object.fromEntries(next.entries()));
  }

  const items = query.data?.data || [];
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Find student housing</h1>
      <p className="text-sm text-[hsl(var(--muted))] mt-1">College-first discovery. Select college ID for distance-aware results.</p>
      <div className="mt-4 grid gap-3 rounded border bg-white p-4 sm:grid-cols-4 text-sm">
        <input className="input" placeholder="College ID" value={q.collegeId || ''} onChange={(e)=>setQ({...q,collegeId:e.target.value})} onBlur={(e)=>update('collegeId', e.target.value)} />
        <select className="input" value={q.type || ''} onChange={(e)=>update('type', e.target.value)}><option value="">All types</option><option value="pg">PG</option><option value="hostel">Hostel</option><option value="flat">Flat</option></select>
        <select className="input" value={q.category || ''} onChange={(e)=>update('category', e.target.value)}><option value="">All categories</option><option value="boys">Boys</option><option value="girls">Girls</option><option value="coliving">Co-living</option></select>
        <select className="input" value={q.sort || 'nearest'} onChange={(e)=>update('sort', e.target.value)}><option value="nearest">Nearest</option><option value="price_asc">Price low-high</option><option value="price_desc">Price high-low</option><option value="newest">Newest</option><option value="beds">Most beds</option></select>
        <input className="input" placeholder="Budget min" value={q.budgetMin||''} onChange={(e)=>setQ({...q,budgetMin:e.target.value})} onBlur={(e)=>update('budgetMin', e.target.value)} />
        <input className="input" placeholder="Budget max" value={q.budgetMax||''} onChange={(e)=>setQ({...q,budgetMax:e.target.value})} onBlur={(e)=>update('budgetMax', e.target.value)} />
        <input className="input" placeholder="Move-in YYYY-MM-DD" value={q.availableBy||''} onChange={(e)=>setQ({...q,availableBy:e.target.value})} onBlur={(e)=>update('availableBy', e.target.value)} />
        <select className="input" value={q.parking || ''} onChange={(e)=>update('parking', e.target.value)}><option value="">Any parking</option><option value="none">None</option><option value="bike">Bike</option><option value="car">Car</option><option value="both">Both</option></select>
      </div>
      {user?.role === 'student' && <p className="mt-3 text-xs text-[hsl(var(--muted))]">Category/gender eligibility is enforced on server during booking.</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <Link key={p.id} to={`/properties/${p.id}`} className="rounded border bg-white p-4 hover:shadow-sm">
            <div className="text-sm text-[hsl(var(--muted))]">{p.type} · {p.category}</div>
            <div className="mt-1 font-medium">{p.name || 'Property'}</div>
            <div className="text-sm text-[hsl(var(--muted))]">{p.locality}{p.city ? `, ${p.city}` : ''}</div>
            <div className="mt-2 text-sm">?{p.priceRange?.minRent ?? 0} - ?{p.priceRange?.maxRent ?? 0} / bed</div>
            <div className="text-xs text-[hsl(var(--muted))]">{p.bedStats?.available ?? 0} beds available{p.distanceM != null ? ` · ${(p.distanceM/1000).toFixed(1)} km` : ''}</div>
          </Link>
        ))}
      </div>
      {query.isLoading && <p className="mt-4 text-sm">Loading...</p>}
      {!query.isLoading && items.length === 0 && <p className="mt-4 text-sm text-[hsl(var(--muted))]">No published properties match these filters.</p>}
    </main>
  );
}
