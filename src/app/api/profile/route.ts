import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Signed-in users keep their master profile in Supabase; visitors keep it in the browser.
export async function GET() {
  const sb = await getServerSupabase();
  if (!sb) return NextResponse.json({ profile: null, signedIn: false });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ profile: null, signedIn: false });
  const { data } = await sb.from("profiles").select("data").eq("owner", auth.user.id).maybeSingle();
  return NextResponse.json({
    profile: (data?.data as Profile | undefined) ?? null,
    signedIn: true,
    user: { email: auth.user.email, name: auth.user.user_metadata?.full_name ?? auth.user.user_metadata?.name },
  });
}

export async function PUT(req: Request) {
  const sb = await getServerSupabase();
  if (!sb) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const raw = await req.text();
  if (raw.length > 500_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const profile = JSON.parse(raw) as Profile;
  const { error } = await sb.from("profiles").upsert({ owner: auth.user.id, data: profile, updated_at: new Date().toISOString() }, { onConflict: "owner" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  // GDPR: delete everything this user stored.
  const sb = await getServerSupabase();
  if (!sb) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await sb.from("tailored_cvs").delete().eq("owner", auth.user.id);
  await sb.from("profiles").delete().eq("owner", auth.user.id);
  return NextResponse.json({ ok: true });
}
