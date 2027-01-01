import { createClient } from '@supabase/supabase-js';

// import.meta.env is missing only in the Node prerender step, which makes no requests.
const env = import.meta.env ?? { VITE_SUPABASE_URL: 'http://prerender.invalid', VITE_SUPABASE_ANON_KEY: 'prerender' };

if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. See .env.example.');
}

export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
