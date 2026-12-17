import { NextResponse } from "next/server";
import { applyQuantifiedAnswers, quantifyQuestions } from "@/lib/ai/features";
import { AiUnavailableError, getClient } from "@/lib/ai/client";
import { takeQuota } from "@/lib/ai/usage";
import { quotaSubject } from "@/lib/request";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { text, language, answers } = (await req.json()) as {
    text: string;
    language?: string;
    answers?: { q: string; a: string }[];
  };
  if (!text || text.length > 1000) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!getClient()) return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
  if (!(await takeQuota(await quotaSubject(), "chat"))) return NextResponse.json({ error: "ai_capped" }, { status: 429 });
  try {
    if (answers?.length) return NextResponse.json({ text: await applyQuantifiedAnswers(text, answers, language ?? "en") });
    return NextResponse.json(await quantifyQuestions(text, language ?? "en"));
  } catch (err) {
    if (!(err instanceof AiUnavailableError)) console.error(err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
  }
}
