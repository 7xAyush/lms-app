import { getSupabaseClient } from './supabaseClient';

export const signInWithEmail = async (email: string, password: string) => {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw error;
  }
  return data;
};

export const signUpWithEmail = async (
  email: string,
  password: string,
  metadata?: Record<string, any>,
) => {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  if (error) {
    throw error;
  }
  return data;
};
