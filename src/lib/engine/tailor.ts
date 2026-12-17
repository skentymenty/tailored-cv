import type {
  Achievement,
  AtsReport,
  ParsedListing,
  Profile,
  RequirementMatch,
  Role,
  SelectedItem,
  SelectedRole,
  TailoredCv,
  TemplateId,
} from "../types";
import { containsPhrase, hasNumber, tokenOverlap } from "./text";

export interface TailorOptions {
  language: string;
  template: TemplateId;
  now?: Date;
}

interface ScoredAchievement {
  a: Achievement;
  score: number;
  matched: string[];
}

function yearOf(d?: string): number | undefined {
  const m = d?.match(/(\d{4})/);
  return m ? parseInt(m[1], 10) : undefined;
}

function roleEndYear(r: Role, now: Date) {
  return r.end && !/present|current|now/i.test(r.end) ? yearOf(r.end) ?? now.getFullYear() : now.getFullYear();
}

function itemText(a: Achievement): string {
  return [a.text, a.metric, a.value, ...(a.skills ?? [])].filter(Boolean).join(" ");
}

/** How well a piece of text covers one requirement keyword: 1 exact/synonym, 0.5 partial, 0 none. */
export function keywordStrength(text: string, keyword: string): number {
  if (containsPhrase(text, keyword)) return 1;
  return tokenOverlap(text, keyword) >= 0.5 ? 0.5 : 0;
}

export function scoreAchievements(profile: Profile, listing: ParsedListing, now = new Date()): ScoredAchievement[] {
  const roleById = new Map(profile.roles.map((r) => [r.id, r]));
  const must = new Set(listing.mustHave);
  const nice = new Set(listing.niceToHave);
  return profile.achievements.map((a) => {
    const text = itemText(a);
    let score = 0;
    const matched: string[] = [];
    for (const k of listing.keywords.concat(listing.mustHave, listing.niceToHave).filter((v, i, arr) => arr.indexOf(v) === i)) {
      const s = keywordStrength(text, k);
      if (!s) continue;
      const w = must.has(k) ? 3 : nice.has(k) ? 1.5 : 0.75;
      score += s * w;
      if (s === 1 || must.has(k)) matched.push(k);
    }
    // Quantified results read stronger; recent roles weigh more.
    if (hasNumber(a.text)) score += 0.75;
    const role = a.roleId ? roleById.get(a.roleId) : undefined;
    if (role) {
      const age = now.getFullYear() - roleEndYear(role, now);
      score *= age <= 2 ? 1.2 : age <= 5 ? 1 : age <= 10 ? 0.8 : 0.6;
    }
    return { a, score: Math.round(score * 100) / 100, matched };
  });
}

function targetBullets(seniority: ParsedListing["seniority"]) {
  switch (seniority) {
    case "junior": return 10;
    case "mid": return 14;
    case "senior": return 18;
    case "lead": return 20;
    default: return 14;
  }
}

export function selectItems(profile: Profile, listing: ParsedListing, now = new Date()): SelectedRole[] {
  const scored = scoreAchievements(profile, listing, now);
  const total = targetBullets(listing.seniority);
  const rolesSorted = [...profile.roles].sort((a, b) => roleEndYear(b, now) - roleEndYear(a, now) || (yearOf(b.start) ?? 0) - (yearOf(a.start) ?? 0));

  const perRole = new Map<string, ScoredAchievement[]>();
  for (const s of scored) {
    if (!s.a.roleId) continue;
    const list = perRole.get(s.a.roleId) ?? [];
    list.push(s);
    perRole.set(s.a.roleId, list);
  }
  for (const list of perRole.values()) list.sort((x, y) => y.score - x.score);

  // Caps: recent roles may show more bullets than older ones.
  const cap = (idx: number) => (idx === 0 ? 6 : idx < 3 ? 4 : 2);
  const chosen = new Map<string, ScoredAchievement[]>();
  // First pass: best item from each of the 3 most recent roles, so the timeline has no holes.
  rolesSorted.forEach((r, idx) => {
    const best = perRole.get(r.id)?.[0];
    if (best && (idx < 3 || best.score > 0)) chosen.set(r.id, [best]);
  });
  // Then fill by global score.
  const pool = scored
    .filter((s) => s.a.roleId && !chosen.get(s.a.roleId!)?.includes(s))
    .sort((x, y) => y.score - x.score);
  let count = [...chosen.values()].reduce((n, l) => n + l.length, 0);
  for (const s of pool) {
    if (count >= total) break;
    if (s.score <= 0) break;
    const idx = rolesSorted.findIndex((r) => r.id === s.a.roleId);
    const list = chosen.get(s.a.roleId!) ?? [];
    if (list.length >= cap(idx)) continue;
    list.push(s);
    chosen.set(s.a.roleId!, list);
    count++;
  }

  return rolesSorted
    .filter((r, idx) => chosen.has(r.id) || idx < 3)
    .map((role) => ({
      role,
      items: (chosen.get(role.id) ?? []).map<SelectedItem>((s) => ({
        achievementId: s.a.id,
        original: s.a.text,
        text: s.a.text,
        reworded: false,
        score: s.score,
        matched: s.matched,
      })),
    }));
}

export function rankSkills(profile: Profile, listing: ParsedListing, max = 16): string[] {
  const reqs = [...listing.mustHave, ...listing.niceToHave, ...listing.keywords];
  const scored = profile.skills.map((s) => ({
    name: s.name,
    score: reqs.reduce((n, k, i) => n + keywordStrength(s.name, k) * (i < listing.mustHave.length ? 3 : 1), 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((s) => s.name);
}

export function fitScore(profile: Profile, listing: ParsedListing): { score: number; matches: RequirementMatch[] } {
  const sources: { id: string; text: string }[] = [
    ...profile.achievements.map((a) => ({ id: a.id, text: itemText(a) })),
    ...profile.skills.map((s) => ({ id: s.id, text: s.name })),
    ...profile.projects.map((p) => ({ id: p.id, text: [p.name, p.description, ...(p.tech ?? [])].join(" ") })),
    ...profile.certifications.map((c) => ({ id: c.id, text: `${c.name} ${c.issuer ?? ""}` })),
    ...profile.education.map((e) => ({ id: e.id, text: `${e.qualification ?? ""} ${e.institution} ${e.highlights ?? ""}` })),
    ...profile.roles.map((r) => ({ id: r.id, text: `${r.title} ${r.employer}` })),
    ...profile.extras.map((x) => ({ id: x.id, text: x.text })),
  ];
  const reqs: { k: string; importance: "must" | "nice" }[] = [
    ...listing.mustHave.map((k) => ({ k, importance: "must" as const })),
    ...listing.niceToHave.map((k) => ({ k, importance: "nice" as const })),
  ];
  let got = 0;
  let possible = 0;
  const matches = reqs.map(({ k, importance }) => {
    let best = 0;
    const evidenceIds: string[] = [];
    for (const s of sources) {
      const st = keywordStrength(s.text, k);
      if (st > 0) evidenceIds.push(s.id);
      best = Math.max(best, st);
    }
    const w = importance === "must" ? 2 : 1;
    possible += w;
    got += best * w;
    return {
      keyword: k,
      importance,
      status: best === 1 ? "met" : best > 0 ? "partial" : "missing",
      evidenceIds: evidenceIds.slice(0, 5),
    } satisfies RequirementMatch;
  });
  return { score: possible ? Math.round((got / possible) * 100) : 0, matches };
}

export function renderPlainText(cv: Omit<TailoredCv, "ats" | "fit" | "aiStatus">): string {
  const lines: string[] = [];
  lines.push(cv.profileName.toUpperCase());
  if (cv.headline) lines.push(cv.headline);
  const c = cv.contact;
  lines.push([c.email, c.phone, c.location, ...(c.links ?? [])].filter(Boolean).join(" | "));
  if (cv.summary) lines.push("", "SUMMARY", cv.summary);
  if (cv.roles.length) {
    lines.push("", "EXPERIENCE");
    for (const r of cv.roles) {
      lines.push(`${r.role.title} - ${r.role.employer}${r.role.location ? `, ${r.role.location}` : ""} (${r.role.start ?? ""} - ${r.role.end ?? "Present"})`);
      for (const i of r.items) lines.push(`- ${i.text}`);
    }
  }
  if (cv.projects.length) {
    lines.push("", "PROJECTS");
    for (const p of cv.projects) lines.push(`${p.name}${p.description ? `: ${p.description}` : ""}`);
  }
  if (cv.skills.length) lines.push("", "SKILLS", cv.skills.join(", "));
  if (cv.education.length) {
    lines.push("", "EDUCATION");
    for (const e of cv.education) lines.push(`${e.qualification ?? ""}${e.qualification ? ", " : ""}${e.institution} (${e.start ?? ""} - ${e.end ?? ""})`);
  }
  if (cv.certifications.length) {
    lines.push("", "CERTIFICATIONS");
    for (const x of cv.certifications) lines.push(`${x.name}${x.issuer ? ` - ${x.issuer}` : ""}${x.date ? ` (${x.date})` : ""}`);
  }
  if (cv.extras.length) {
    lines.push("", "ADDITIONAL");
    for (const x of cv.extras) lines.push(`${x.text}`);
  }
  return lines.join("\n");
}

export function atsCheck(cv: Omit<TailoredCv, "ats" | "fit" | "aiStatus">): AtsReport {
  const plainText = renderPlainText(cv);
  const keys = [...new Set([...cv.listing.mustHave, ...cv.listing.niceToHave, ...cv.listing.keywords.slice(0, 15)])];
  const found = keys.filter((k) => containsPhrase(plainText, k));
  const missing = keys.filter((k) => !found.includes(k));
  const warnings: string[] = [];
  if (!cv.contact.email) warnings.push("noEmail");
  if (!cv.contact.phone) warnings.push("noPhone");
  if (cv.roles.some((r) => !r.role.start)) warnings.push("missingDates");
  const words = plainText.split(/\s+/).length;
  if (words > 1100) warnings.push("tooLong");
  const bullets = cv.roles.flatMap((r) => r.items);
  if (bullets.length && bullets.filter((b) => hasNumber(b.text)).length / bullets.length < 0.3) warnings.push("fewNumbers");
  if (/[★✓✔►■●◆]/.test(plainText)) warnings.push("symbols");
  return {
    plainText,
    coverage: keys.length ? Math.round((found.length / keys.length) * 100) : 0,
    found,
    missing,
    warnings,
  };
}

/** Code-only tailoring: selection, fit score and ATS check. AI rewording is applied afterwards. */
export function tailor(input: Profile, listing: ParsedListing, opts: TailorOptions): TailoredCv {
  const now = opts.now ?? new Date();
  // Imported items the user has not confirmed yet never reach a CV.
  const profile: Profile = { ...input, achievements: input.achievements.filter((a) => a.verified !== false && a.text.trim()) };
  const roles = selectItems(profile, listing, now);
  const skills = rankSkills(profile, listing);
  const projects = [...profile.projects]
    .map((p) => ({ p, s: listing.keywords.reduce((n, k) => n + keywordStrength(`${p.name} ${p.description ?? ""} ${(p.tech ?? []).join(" ")}`, k), 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.p);
  const base = {
    profileName: profile.name,
    headline: profile.headline,
    summary: profile.summary,
    contact: profile.contact,
    roles,
    projects,
    skills,
    education: profile.education,
    certifications: profile.certifications,
    extras: profile.extras,
    listing,
    language: opts.language,
    template: opts.template,
  };
  return { ...base, fit: fitScore(profile, listing), ats: atsCheck(base), aiStatus: "original" };
}

/** Recompute the ATS report after rewording changes the text. */
export function refreshAts(cv: TailoredCv): TailoredCv {
  return { ...cv, ats: atsCheck(cv) };
}
