import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import { parseCvText } from "@/lib/ai/features";
import { AiUnavailableError, getClient } from "@/lib/ai/client";
import { takeQuota } from "@/lib/ai/usage";
import { cvToPatch } from "@/lib/import/cv";
import { heuristicCvParse } from "@/lib/import/merge";
import { quotaSubject } from "@/lib/request";

export const maxDuration = 60;

const MAX_BYTES = 5 * 1024 * 1024;

async function fileToText(file: File): Promise<string> {
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join("\n") : text;
  }
  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return value;
  }
  if (name.endsWith(".txt") || file.type.startsWith("text/")) return buf.toString("utf8");
  throw new Error("unsupported");
}

// Uploaded CVs are parsed in memory and not stored; results come back as suggestions to confirm.
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "too_large" }, { status: 413 });

  let text: string;
  try {
    text = await fileToText(file);
  } catch {
    return NextResponse.json({ error: "unsupported_file" }, { status: 415 });
  }
  if (text.trim().length < 50) return NextResponse.json({ error: "no_text" }, { status: 422 });

  if (getClient() && (await takeQuota(await quotaSubject(), "chat"))) {
    try {
      return NextResponse.json({ patch: cvToPatch(await parseCvText(text)), method: "ai" });
    } catch (err) {
      if (!(err instanceof AiUnavailableError)) console.error(err);
    }
  }
  return NextResponse.json({ patch: heuristicCvParse(text), method: "basic" });
}
