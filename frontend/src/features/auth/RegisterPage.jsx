import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { useAuthStore } from './authStore.js';

const schema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(['student','owner']) });

export function RegisterPage() {
  const nav = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '', role: 'student' } });
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(async (values) => {
        try { const res = await api.post('/auth/register', values); setSession(res.data.user, res.data.accessToken); toast.success('Account created. Check console/email for verification.'); nav('/profile'); }
        catch (e) { toast.error(e.message || 'Registration failed'); }
      })}>
        <label className="block text-sm">Name<input className="input" {...form.register('name')} /></label>
        <label className="block text-sm">Email<input className="input" {...form.register('email')} /></label>
        <label className="block text-sm">Password<input type="password" className="input" {...form.register('password')} /></label>
        <label className="block text-sm">Role<select className="input" {...form.register('role')}><option value="student">Student</option><option value="owner">Owner</option></select></label>
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white" disabled={form.formState.isSubmitting}>Register</button>
      </form>
      <p className="mt-4 text-sm"><Link to="/login" className="underline">Already have an account?</Link></p>
    </main>
  );
}
