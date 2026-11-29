import { Link } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/authStore.js';

export function HomePage() {
  const user = useAuthStore((s) => s.user);
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Grahashala</h1>
      <p className="mt-2 max-w-2xl text-sm text-[hsl(var(--muted))]">College-student housing discovery and bed-level booking prototype.</p>
      <div className="mt-6 flex gap-3 text-sm"><Link className="rounded border px-4 py-2" to="/search">Browse</Link>
        {user ? <Link className="rounded bg-[hsl(var(--primary))] px-4 py-2 text-white" to="/profile">Profile</Link> : <><Link className="rounded bg-[hsl(var(--primary))] px-4 py-2 text-white" to="/register">Register</Link><Link className="rounded border px-4 py-2" to="/login">Login</Link></>}
      </div>
    </main>
  );
}

