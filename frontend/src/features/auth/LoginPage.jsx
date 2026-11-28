import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { useAuthStore } from './authStore.js';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export function LoginPage() {
  const nav = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(async (values) => {
        try { const res = await api.post('/auth/login', values); setSession(res.data.user, res.data.accessToken); toast.success('Logged in'); nav('/profile'); }
        catch (e) { toast.error(e.message || 'Login failed'); }
      })}>
        <label className="block text-sm">Email<input className="input" {...form.register('email')} /></label>
        <label className="block text-sm">Password<input type="password" className="input" {...form.register('password')} /></label>
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white" disabled={form.formState.isSubmitting}>Log in</button>
      </form>
      <div className="mt-4 flex justify-between text-sm"><Link to="/register" className="underline">Create account</Link><Link to="/forgot-password" className="underline">Forgot password?</Link></div>
    </main>
  );
}
