import type { Profile } from "../types";
import { newId } from "../types";
import { normalize } from "../engine/text";

type ProfilePatch = Partial<Omit<Profile, "id">>;

const same = (a?: string, b?: string) => normalize(a ?? "") === normalize(b ?? "");

/**
 * Merge imported or chat-extracted items into the profile without duplicates.
 * Imported achievements keep verified=false until the user confirms them.
 */
export function mergeProfile(base: Profile, patch: ProfilePatch): Profile {
  const next: Profile = structuredClone(base);
  if (!next.name && patch.name) next.name = patch.name;
  if (!next.headline && patch.headline) next.headline = patch.headline;
  if (!next.summary && patch.summary) next.summary = patch.summary;
  if (patch.contact) {
    next.contact = {
      ...patch.contact,
      ...Object.fromEntries(Object.entries(next.contact).filter(([, v]) => v && (!Array.isArray(v) || v.length))),
    };
  }

  // Map incoming role ids to existing ones when employer + title match.
  const roleMap = new Map<string, string>();
  for (const r of patch.roles ?? []) {
    const existing = next.roles.find((x) => same(x.employer, r.employer) && (same(x.title, r.title) || !r.title));
    if (existing) {
      roleMap.set(r.id, existing.id);
      existing.start ??= r.start;
      existing.end ??= r.end;
      existing.location ??= r.location;
    } else {
      next.roles.push(r);
      roleMap.set(r.id, r.id);
    }
  }
  for (const a of patch.achievements ?? []) {
    const roleId = a.roleId ? roleMap.get(a.roleId) ?? a.roleId : undefined;
    if (next.achievements.some((x) => same(x.text, a.text))) continue;
    next.achievements.push({ ...a, roleId, verified: a.verified ?? false });
  }
  for (const s of patch.skills ?? []) if (!next.skills.some((x) => same(x.name, s.name))) next.skills.push(s);
  for (const e of patch.education ?? []) if (!next.education.some((x) => same(x.institution, e.institution) && same(x.qualification, e.qualification))) next.education.push(e);
  for (const c of patch.certifications ?? []) if (!next.certifications.some((x) => same(x.name, c.name))) next.certifications.push(c);
  for (const p of patch.projects ?? []) if (!next.projects.some((x) => same(x.name, p.name))) next.projects.push(p);
  for (const x of patch.extras ?? []) if (!next.extras.some((y) => same(y.text, x.text))) next.extras.push(x);
  next.updatedAt = new Date().toISOString();
  return next;
}

/** Fallback CV parser for when the AI is unavailable: headings + bullets, best effort. */
export function heuristicCvParse(text: string): ProfilePatch {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
  const phone = text.match(/\+?\d[\d\s().-]{7,}\d/)?.[0];
  const links = [...text.matchAll(/https?:\/\/\S+|linkedin\.com\/in\/\S+|github\.com\/\S+/g)].map((m) => m[0]);
  const roles: Profile["roles"] = [];
  const achievements: Profile["achievements"] = [];
  const dateRange = /((?:[A-Za-z]{3,9}\.?\s)?\d{4})\s*[-–—to]+\s*((?:[A-Za-z]{3,9}\.?\s)?\d{4}|present|current|now)/i;
  let current: string | undefined;
  for (const line of lines) {
    const d = line.match(dateRange);
    if (d && line.length < 140) {
      const rest = line.replace(dateRange, "").replace(/[|,·•\-–—]+\s*$/, "").trim();
      const [title, employer] = rest.split(/\s+(?:at|@|-|–|—|\||,)\s+/);
      const id = newId();
      roles.push({ id, title: title || rest, employer: employer || "", start: d[1], end: /present|current|now/i.test(d[2]) ? undefined : d[2] });
      current = id;
      continue;
    }
    if (current && /^[•·▪\-–*]/.test(line)) achievements.push({ id: newId(), roleId: current, text: line.replace(/^[•·▪\-–*]\s*/, ""), verified: false });
  }
  return { name: lines[0]?.length < 60 ? lines[0] : undefined, contact: { email, phone, links }, roles, achievements };
}
