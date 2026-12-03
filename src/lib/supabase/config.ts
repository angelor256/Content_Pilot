/**
 * Supabase is optional in development: without these variables the app runs in
 * DEMO MODE (no login, sample data). Only the public URL and anon key are read
 * here; the service-role key is never imported by app code.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
