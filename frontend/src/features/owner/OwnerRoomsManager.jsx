import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';

const sharingBedCount = { single: 1, double: 2, triple: 3, quad: 4, dorm: 6 };

export function OwnerRoomsManager({ propertyId }) {
  const qc = useQueryClient();
  const roomsQ = useQuery({ queryKey: ['owner-rooms', propertyId], queryFn: () => api.get(`/owner/properties/${propertyId}/rooms`, { auth: true }), enabled: !!propertyId });
  const [room, setRoom] = useState({ name: 'R-1', sharingType: 'double', rentPerBed: 5000, depositPerBed: 5000 });
  const [bulk, setBulk] = useState({ prefix: 'A', count: 5, sharingType: 'double', rentPerBed: 5000, depositPerBed: 5000 });

  async function refresh() { await qc.invalidateQueries({ queryKey: ['owner-rooms', propertyId] }); }

  if (!propertyId) return <p className="text-sm text-[hsl(var(--muted))]">Save property draft first to manage rooms and beds.</p>;
  return (
    <div className="space-y-4">
      <div className="rounded border p-3 space-y-2">
        <div className="font-medium text-sm">Add room</div>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" value={room.name} onChange={(e)=>setRoom({...room,name:e.target.value})} placeholder="Room name" />
          <select className="input" value={room.sharingType} onChange={(e)=>setRoom({...room,sharingType:e.target.value})}>{Object.keys(sharingBedCount).map(t=><option key={t} value={t}>{t}</option>)}</select>
          <input className="input" type="number" value={room.rentPerBed} onChange={(e)=>setRoom({...room,rentPerBed:Number(e.target.value)})} placeholder="Rent/bed" />
          <input className="input" type="number" value={room.depositPerBed} onChange={(e)=>setRoom({...room,depositPerBed:Number(e.target.value)})} placeholder="Deposit/bed" />
        </div>
        <button className="rounded bg-[hsl(var(--primary))] px-3 py-2 text-sm text-white" onClick={async ()=>{ try { await api.post(`/owner/properties/${propertyId}/rooms`, room, { auth:true }); toast.success('Room added'); refresh(); } catch(e){ toast.error(e.message); } }}>Add room</button>
      </div>

      <div className="rounded border p-3 space-y-2">
        <div className="font-medium text-sm">Bulk create rooms</div>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" value={bulk.prefix} onChange={(e)=>setBulk({...bulk,prefix:e.target.value})} placeholder="Prefix" />
          <input className="input" type="number" value={bulk.count} onChange={(e)=>setBulk({...bulk,count:Number(e.target.value)})} placeholder="Count" />
          <select className="input" value={bulk.sharingType} onChange={(e)=>setBulk({...bulk,sharingType:e.target.value})}>{Object.keys(sharingBedCount).map(t=><option key={t} value={t}>{t}</option>)}</select>
          <input className="input" type="number" value={bulk.rentPerBed} onChange={(e)=>setBulk({...bulk,rentPerBed:Number(e.target.value)})} placeholder="Rent/bed" />
          <input className="input" type="number" value={bulk.depositPerBed} onChange={(e)=>setBulk({...bulk,depositPerBed:Number(e.target.value)})} placeholder="Deposit/bed" />
        </div>
        <div className="flex gap-2">
          <button className="rounded border px-3 py-2 text-sm" onClick={async ()=>{ try { await api.post(`/owner/properties/${propertyId}/rooms/bulk`, bulk, { auth:true }); toast.success('Rooms created'); refresh(); } catch(e){ toast.error(e.message); } }}>Bulk create</button>
          <button className="rounded border px-3 py-2 text-sm" onClick={async ()=>{ try { await api.post(`/owner/properties/${propertyId}/rooms/apply-type`, { sharingType: bulk.sharingType, rentPerBed: bulk.rentPerBed, depositPerBed: bulk.depositPerBed }, { auth:true }); toast.success('Applied to type'); refresh(); } catch(e){ toast.error(e.message); } }}>Apply price to type</button>
        </div>
      </div>

      <div className="space-y-2">
        {(roomsQ.data?.data || []).map((r) => (
          <div key={r.id} className="rounded border p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium">{r.name} · {r.sharingType} · ?{r.rentPerBed}/bed · ?{r.depositPerBed} deposit</div>
              <button className="text-xs underline" onClick={async ()=>{ try { await api.delete(`/owner/rooms/${r.id}`, { auth: true }); toast.success('Room deleted'); refresh(); } catch(e){ toast.error(e.message); } }}>Delete</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(r.beds || []).map((b) => (
                <button key={b.id} className={`rounded border px-2 py-1 text-xs ${b.status==='available'?'bg-green-50':b.status==='blocked'?'bg-gray-100':b.status==='held'?'bg-amber-50':'bg-red-50'}`} onClick={async ()=>{
                  if (['held','booked'].includes(b.status)) return;
                  const next = b.status === 'available' ? 'blocked' : 'available';
                  try { await api.patch(`/owner/beds/${b.id}`, { status: next }, { auth:true }); refresh(); } catch(e){ toast.error(e.message); }
                }}>{b.label} ({b.status})</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
