"use client";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

let client: ReturnType<typeof createClient<Database>> | null = null;

/**
 * Anon-key Supabase client for the browser: read-only queries and Realtime
 * subscriptions. RLS policies (see supabase/schema.sql) restrict this key to
 * SELECT only — all writes go through server-side route handlers. No auth in
 * this demo, so we don't need @supabase/ssr's cookie-session handling.
 */
export function getSupabaseBrowserClient() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables."
    );
  }

  client = createClient<Database>(url, anonKey);
  return client;
}
