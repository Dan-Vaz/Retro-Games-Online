import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export async function signUpWithEmail(email: string, password: string): Promise<{ session: Session | null }> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return { session: data.session };
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export function onAuthStateChange(callback: (user: User | null) => void): void {
  supabase.auth.getSession().then(({ data }) => callback(data.session?.user ?? null));
  supabase.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
}
