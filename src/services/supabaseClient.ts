import { createClient, SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  (typeof extra.SUPABASE_URL === 'string' ? extra.SUPABASE_URL : undefined) ||
  (typeof extra.supabaseUrl === 'string' ? extra.supabaseUrl : undefined);
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  (typeof extra.SUPABASE_ANON_KEY === 'string' ? extra.SUPABASE_ANON_KEY : undefined) ||
  (typeof extra.supabaseAnonKey === 'string' ? extra.supabaseAnonKey : undefined);

let supabase: SupabaseClient | null = null;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    'Supabase credentials are missing. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your environment or app config.',
  );
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export const getSupabaseClient = () => {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
};
