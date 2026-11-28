import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

type HealthResponse = {
  data: {
    status: string;
    timestamp: string;
    db: { connected: boolean; replicaSet: boolean | null; message: string };
  };
};

export function App() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => api.get<HealthResponse>('/health'),
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-[hsl(var(--primary))]">Grahashala</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          College-student housing, booked by bed.
        </h1>
        <p className="max-w-2xl text-sm text-[hsl(var(--muted))] sm:text-base">
          Phase 1 foundation is running. API health and workspace tooling are wired; product modules land in
          subsequent phases.
        </p>
      </header>

      <section className="rounded-[var(--radius)] border bg-[hsl(var(--surface))] p-5 shadow-sm">
        <h2 className="text-lg font-medium">API health</h2>
        {health.isLoading && <p className="mt-3 text-sm text-[hsl(var(--muted))]">Checking API...</p>}
        {health.isError && (
          <p className="mt-3 text-sm text-[hsl(var(--danger))]">
            Unable to reach API. Start the server and confirm <code>VITE_API_URL</code>.
          </p>
        )}
        {health.data && (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[hsl(var(--muted))]">Status</dt>
              <dd className="font-medium">{health.data.data.status}</dd>
            </div>
            <div>
              <dt className="text-[hsl(var(--muted))]">Database</dt>
              <dd className="font-medium">{health.data.data.db.message}</dd>
            </div>
          </dl>
        )}
      </section>
    </main>
  );
}
