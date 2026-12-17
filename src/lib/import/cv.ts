import type { Profile } from "../types";
import { newId } from "../types";

// Shape returned by the AI CV parser (see lib/ai/features.ts).
export interface ParsedCvShape {
  name: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  links: string[];
  roles: { employer: string; title: string; location: string; start: string; end: string; achievements: string[] }[];
  skills: string[];
  education: { institution: string; qualification: string; start: string; end: string; grade: string }[];
  certifications: { name: string; issuer: string; date: string }[];
  projects: { name: string; description: string; link: string }[];
  languages: string[];
}

const opt = (s?: string) => (s && s.trim() ? s.trim() : undefined);

export function cvToPatch(cv: ParsedCvShape): Partial<Omit<Profile, "id">> {
  const roles: Profile["roles"] = [];
  const achievements: Profile["achievements"] = [];
  for (const r of cv.roles) {
    const id = newId();
    roles.push({ id, employer: r.employer, title: r.title, location: opt(r.location), start: opt(r.start), end: opt(r.end) });
    for (const text of r.achievements) if (text.trim()) achievements.push({ id: newId(), roleId: id, text: text.trim(), verified: false });
  }
  return {
    name: opt(cv.name),
    headline: opt(cv.headline),
    summary: opt(cv.summary),
    contact: { email: opt(cv.email), phone: opt(cv.phone), location: opt(cv.location), links: cv.links.filter(Boolean) },
    roles,
    achievements,
    skills: cv.skills.filter(Boolean).map((name) => ({ id: newId(), name })),
    education: cv.education.map((e) => ({ id: newId(), institution: e.institution, qualification: opt(e.qualification), start: opt(e.start), end: opt(e.end), grade: opt(e.grade) })),
    certifications: cv.certifications.map((c) => ({ id: newId(), name: c.name, issuer: opt(c.issuer), date: opt(c.date) })),
    projects: cv.projects.map((p) => ({ id: newId(), name: p.name, description: opt(p.description), link: opt(p.link), source: "cv" as const })),
    extras: cv.languages.filter(Boolean).map((text) => ({ id: newId(), type: "language" as const, text })),
  };
}
