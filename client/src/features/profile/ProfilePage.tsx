import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuthStore } from '@/features/auth/authStore';

type Me = { id: string; name: string; email: string; role: 'student' | 'owner' | 'admin'; emailVerified: boolean; student?: { verificationStatus?: string } | null };

export function ProfilePage() {
  const clear = useAuthStore((s) => s.clear);
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.get<{ data: Me }>('/me', { auth: true }) });
  const user = me.data?.data;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <button className="rounded border px-3 py-2 text-sm" onClick={async () => { try { await api.post('/auth/logout', {}, { auth: true }); } finally { clear(); } }}>Logout</button>
      </div>
      {me.isLoading && <p className="mt-4 text-sm">Loading...</p>}
      {user && (
        <div className="mt-6 rounded border bg-white p-4 text-sm">
          <div><span className="text-[hsl(var(--muted))]">Name:</span> {user.name}</div>
          <div><span className="text-[hsl(var(--muted))]">Email:</span> {user.email}</div>
          <div><span className="text-[hsl(var(--muted))]">Role:</span> {user.role}</div>
          <div><span className="text-[hsl(var(--muted))]">Email verified:</span> {String(user.emailVerified)}</div>
          {user.role === 'student' && <Link to="/student/verification" className="mt-3 inline-block underline">Student verification</Link>}
        </div>
      )}
    </main>
  );
}