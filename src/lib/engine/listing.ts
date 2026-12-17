import type { ParsedListing } from "../types";
import { MUST_HEADINGS, NICE_HEADINGS, OTHER_HEADINGS, SENIORITY, SKILL_TERMS } from "./skills-dictionary";
import { canonical, containsPhrase, isStopword, normalize } from "./text";

type Section = "must" | "nice" | "other" | "intro";

function guessLanguage(text: string): string {
  const sample = text.slice(0, 3000).toLowerCase();
  if (/[\u0370-\u03ff]/.test(sample)) return "el";
  const scores: Record<string, number> = { en: 0, es: 0, fr: 0, de: 0, it: 0, pt: 0, nl: 0, pl: 0 };
  const markers: Record<string, string[]> = {
    en: [" the ", " and ", " you ", " with ", " experience "],
    es: [" el ", " los ", " con ", " experiencia ", " para "],
    fr: [" le ", " les ", " avec ", " expérience ", " vous "],
    de: [" und ", " die ", " mit ", " erfahrung ", " sie "],
    it: [" il ", " con ", " esperienza ", " della ", " per "],
    pt: [" o ", " com ", " experiência ", " para ", " você "],
    nl: [" de ", " het ", " met ", " ervaring ", " je "],
    pl: [" i ", " z ", " doświadczenie ", " oraz ", " w "],
  };
  for (const [lang, words] of Object.entries(markers))
    for (const w of words) scores[lang] += sample.split(w).length - 1;
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

/** Capitalised or symbol-bearing tokens that look like tools or proper skills (e.g. "Figma", "C#", "SAP S/4HANA"). */
function properTerms(line: string): string[] {
  const out: string[] = [];
  const re = /\b([A-Z][a-zA-Z0-9]*(?:[.+#/-][A-Za-z0-9+#]+)*|[A-Z]{2,}[0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const w = m[1];
    const n = normalize(w);
    if (n.length < 2 || isStopword(n)) continue;
    // skip sentence-initial ordinary words: require an inner capital, digit, symbol or all-caps
    const isSentenceStart = m.index === 0 || /[.:•\-*]\s*$/.test(line.slice(0, m.index));
    const looksTechnical = /[A-Z].*[A-Z]|[0-9+#./]/.test(w);
    if (isSentenceStart && !looksTechnical) continue;
    out.push(w);
  }
  return out;
}

const COMMON_CAPITALISED = new Set(
  ("we you our the this they team company role about apply benefits salary remote hybrid office london europe uk us usa monday friday " +
    "engineer developer manager senior junior lead head specialist analyst intern assistant associate officer director requirements nice")
    .split(" "),
);

export function parseListing(raw: string): ParsedListing {
  const text = raw.replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  const title = (lines.find((l) => l.length < 90 && !/[.!?]$/.test(l)) ?? lines[0] ?? "Untitled role").replace(/^(job title|role|position)\s*[:\-]\s*/i, "");
  const companyMatch = text.match(/(?:at|@|company:|join)\s+([A-Z][\w&.\- ]{1,40}?)(?:[,.\n!]| is | are | we )/);

  let seniority: ParsedListing["seniority"] = "unknown";
  for (const s of SENIORITY) if (s.re.test(title)) { seniority = s.level; break; }
  if (seniority === "unknown") {
    const yrs = text.match(/(\d+)\+?\s*(?:years|yrs|χρόνια|años|ans|jahre|anni|anos|jaar|lat)/i);
    if (yrs) {
      const y = parseInt(yrs[1], 10);
      seniority = y >= 7 ? "lead" : y >= 5 ? "senior" : y >= 2 ? "mid" : "junior";
    }
  }

  const counts = new Map<string, { term: string; must: number; nice: number; other: number; first: number }>();
  const bump = (term: string, section: Section, pos: number) => {
    const key = canonical(term);
    if (!key || COMMON_CAPITALISED.has(key)) return;
    const e = counts.get(key) ?? { term, must: 0, nice: 0, other: 0, first: pos };
    if (section === "must") e.must++;
    else if (section === "nice") e.nice++;
    else e.other++;
    counts.set(key, e);
  };

  let section: Section = "intro";
  lines.forEach((line, i) => {
    const isHeading = line.length < 70 && (/[:：]$/.test(line) || !/[.,;]/.test(line)) && !/^[-•*·]/.test(line);
    if (isHeading) {
      if (NICE_HEADINGS.test(line)) { section = "nice"; return; }
      if (MUST_HEADINGS.test(line)) { section = "must"; return; }
      if (OTHER_HEADINGS.test(line)) { section = "other"; return; }
    }
    // Inline cues override the section for a single line.
    let lineSection: Section = section;
    if (/\b(nice to have|bonus|a plus|preferred|desirable|ideally)\b/i.test(line)) lineSection = "nice";
    else if (/\b(must|required|essential|you have|minimum)\b/i.test(line)) lineSection = section === "nice" ? "nice" : "must";

    for (const term of SKILL_TERMS) if (containsPhrase(line, term)) bump(term, lineSection, i);
    for (const term of properTerms(line)) bump(term, lineSection, i);
  });

  const entries = [...counts.entries()].map(([key, e]) => ({
    key,
    label: e.term,
    weight: e.must * 3 + e.nice * 1.5 + e.other + (SKILL_TERMS.includes(key) ? 1 : 0),
    ...e,
  }));
  // A sub-term ("node") is dropped when a longer selected term contains it ("node.js").
  entries.sort((a, b) => b.weight - a.weight || a.first - b.first);

  const intro = entries.filter((e) => e.must === 0 && e.nice === 0);
  let mustHave = entries.filter((e) => e.must > 0 && e.must >= e.nice).map((e) => e.label);
  const niceToHave = entries.filter((e) => e.nice > 0 && e.nice > e.must).map((e) => e.label);
  // No explicit requirements section: treat the strongest terms as must-haves.
  if (!mustHave.length) mustHave = intro.slice(0, 8).map((e) => e.label);

  // Show each keyword as the listing wrote it ("TypeScript", not "typescript").
  const display = (label: string) => {
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.match(new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "iu"))?.[0] ?? label;
  };
  for (const e of entries) e.label = display(e.label);
  mustHave = mustHave.map(display);
  const nice = niceToHave.map(display);
  const keywords = entries.slice(0, 30).map((e) => e.label);

  return {
    title: title.slice(0, 120),
    company: companyMatch?.[1]?.trim(),
    seniority,
    mustHave: mustHave.slice(0, 15),
    niceToHave: nice.slice(0, 10),
    keywords,
    language: guessLanguage(text),
  };
}
