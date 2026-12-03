"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

/** Browser client acting as the signed-in user. Used ONLY for direct-to-Storage uploads (RLS applies). */
export const createBrowserSupabase = () => createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
