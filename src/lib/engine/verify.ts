import { normalize } from "./text";

function numbers(s: string): string[] {
  return (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", "."));
}

function properNouns(s: string): string[] {
  // Capitalised words not at a sentence start, plus tech-looking tokens.
  const out: string[] = [];
  const re = /(?<![.!?]\s|^)\b([A-Z][\p{L}0-9]*(?:[.+#][\p{L}0-9+#]+)*|[A-Z]{2,})\b/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out.push(m[1]);
  return out;
}

export interface VerifyResult {
  ok: boolean;
  problems: string[];
}

/**
 * Honesty check for one reworded line. Every number and proper noun in the
 * rewrite must appear in the original line or elsewhere in the user's profile.
 */
export function verifyRewrite(original: string, rewritten: string, profileCorpus: string): VerifyResult {
  const problems: string[] = [];
  const srcNums = new Set(numbers(original));
  for (const n of numbers(rewritten)) if (!srcNums.has(n)) problems.push(`number:${n}`);
  const corpus = ` ${normalize(original + " " + profileCorpus)} `;
  for (const p of properNouns(rewritten)) {
    if (!corpus.includes(` ${normalize(p)} `) && !corpus.includes(normalize(p))) problems.push(`term:${p}`);
  }
  if (rewritten.length > original.length * 2.2 + 40) problems.push("tooLong");
  if (!rewritten.trim()) problems.push("empty");
  return { ok: problems.length === 0, problems };
}
