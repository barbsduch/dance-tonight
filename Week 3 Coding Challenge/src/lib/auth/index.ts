import { MockAuthBackend } from "./mock";
import { SupabaseAuthBackend } from "./supabase";
import type { AuthBackend } from "./types";

let backend: AuthBackend | null = null;

/**
 * Picks the backend once per page load.
 * Supabase keys in .env.local → real Supabase. No keys → local mock (localhost only).
 */
export function getAuthBackend(): AuthBackend {
  if (backend) return backend;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  backend = url && key ? new SupabaseAuthBackend(url, key) : new MockAuthBackend();
  return backend;
}

export * from "./types";
