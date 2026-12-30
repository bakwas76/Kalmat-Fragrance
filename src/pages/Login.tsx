import { useRef } from 'react';
import { gsap, useMotion } from '../lib/motion';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import GoogleButton from '@/components/GoogleButton';
import Seo from '@/components/Seo';

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const redirectTo = params.get('redirect') || '/account';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && user) navigate(redirectTo, { replace: true }); }, [user, loading, navigate, redirectTo]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { toast(error.message === 'Invalid login credentials' ? 'Invalid email or password' : error.message, 'error'); return; }
    toast('Welcome back');
    navigate(redirectTo, { replace: true });
  };

  return (
    <AuthSplit>
      <Seo title="Sign In" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mx-auto w-full max-w-sm">
        <p className="kx-eyebrow">Welcome Back</p>
        <h1 className="kx-title kx-title-card mt-3 text-charcoal">Sign In</h1>
        <div className="kx-gold-line mt-5" />
        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <label className="block"><span className="kx-field-label block">Email</span><div className="relative"><Mail size={15} className="absolute left-0 top-3.5 text-ink-mute" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="kx-input pl-7" placeholder="you@email.com" /></div></label>
          <label className="block"><span className="kx-field-label block">Password</span><div className="relative"><Lock size={15} className="absolute left-0 top-3.5 text-ink-mute" /><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="kx-input pl-7" placeholder="••••••••" /></div></label>
          <div className="flex justify-end"><Link to="/forgot-password" className="text-xs text-ink-mute hover:text-gold-deep">Forgot password?</Link></div>
          <button type="submit" disabled={busy} className="kx-btn-solid w-full">{busy ? <Loader2 size={14} className="animate-spin" /> : <>Sign In <ArrowRight size={14} /></>}</button>
        </form>
        <div className="my-7 flex items-center gap-4"><div className="h-px flex-1 bg-line" /><span className="text-[10px] uppercase text-ink-mute" style={{ letterSpacing: '0.24em' }}>or</span><div className="h-px flex-1 bg-line" /></div>
        <GoogleButton />
        <p className="mt-8 text-center text-sm text-ink-soft">New to Kalmat? <Link to="/signup" className="text-gold-deep underline-offset-4 hover:underline">Create an account</Link></p>
      </motion.div>
    </AuthSplit>
  );
}

export function AuthSplit({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion(ref, () => {
    gsap.from('[data-auth-arch]', { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'power4.inOut' });
    gsap.fromTo('[data-auth-img]', { scale: 1.25 }, { scale: 1, duration: 2.2, ease: 'power3.out' });
  });

  return (
    <div ref={ref} className="grid min-h-[calc(100svh-var(--header-h,0px))] lg:grid-cols-2">
      <div className="flex items-center justify-center bg-ivory px-6 py-12 lg:px-12">{children}</div>
      <div className="kx-wine relative hidden items-end justify-center px-12 pt-12 lg:flex">
        <div data-auth-arch className="relative h-full min-h-[560px] w-full max-w-md overflow-hidden rounded-t-[999px] border border-b-0 border-ivory/30">
          <img data-auth-img src="/sign up.png" alt="Kalmat Fragrance" className="absolute inset-0 h-full w-full object-cover object-[64%_center]" />
        </div>
      </div>
    </div>
  );
}
