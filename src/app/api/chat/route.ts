import { NextResponse } from "next/server";
import { chatTurn } from "@/lib/ai/features";
import { AiUnavailableError, getClient } from "@/lib/ai/client";
import { takeQuota } from "@/lib/ai/usage";
import { quotaSubject } from "@/lib/request";
import type { Profile } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { history, profile, language } = (await req.json()) as {
    history: { role: "user" | "assistant"; content: string }[];
    profile: Profile;
    language?: string;
  };
  if (!Array.isArray(history) || !history.length) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (history.some((m) => m.content.length > 4000)) return NextResponse.json({ error: "too_long" }, { status: 413 });
  if (!getClient()) return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
  if (!(await takeQuota(await quotaSubject(), "chat"))) return NextResponse.json({ error: "ai_capped" }, { status: 429 });
  try {
    return NextResponse.json(await chatTurn(history, profile, language ?? "en"));
  } catch (err) {
    if (!(err instanceof AiUnavailableError)) console.error(err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
  }
}
