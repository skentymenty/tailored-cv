import type { Profile } from "./types";

/** Rough profile completeness, 0-100, for the meter. */
export function completeness(p: Profile): number {
  const checks = [
    Boolean(p.name),
    Boolean(p.contact.email),
    Boolean(p.contact.phone || p.contact.location),
    Boolean(p.headline || p.summary),
    p.roles.length > 0,
    p.roles.length > 0 && p.roles.every((r) => r.start),
    p.achievements.length >= 3,
    p.achievements.length >= 8,
    p.achievements.filter((a) => /\d/.test(a.text)).length >= 3,
    p.skills.length >= 5,
    p.education.length > 0,
    p.achievements.every((a) => a.verified !== false),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
