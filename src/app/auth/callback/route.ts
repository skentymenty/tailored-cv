import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

// OAuth return URL for LinkedIn (OIDC), Google and Microsoft (Azure) sign-in.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/build";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/build";
  if (code) {
    const sb = await getServerSupabase();
    await sb?.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
