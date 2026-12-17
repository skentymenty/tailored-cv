"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function getBrowserSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createBrowserClient(url, key) : null;
  return client;
}

export type OAuthProvider = "linkedin_oidc" | "google" | "azure";

export async function signIn(provider: OAuthProvider) {
  const sb = getBrowserSupabase();
  if (!sb) return false;
  await sb.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname)}`,
      scopes: provider === "azure" ? "email openid profile" : undefined,
    },
  });
  return true;
}

export async function signOut() {
  await getBrowserSupabase()?.auth.signOut();
}
