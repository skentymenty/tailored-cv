// Master profile data model. Every fact is stored once, as a small item with
// a stable id, so the tailoring engine can pick and cite individual items.

export type Id = string;

export interface Contact {
  email?: string;
  phone?: string;
  location?: string;
  links?: string[];
}

export interface Role {
  id: Id;
  employer: string;
  title: string;
  location?: string;
  start?: string; // YYYY-MM or YYYY
  end?: string; // YYYY-MM, YYYY, or undefined for "present"
  employmentType?: string;
}

export interface Achievement {
  id: Id;
  roleId?: Id;
  projectId?: Id;
  text: string;
  metric?: string;
  value?: string;
  skills?: string[];
  evidenceLink?: string;
  verified?: boolean; // user confirmed this item (imports start unconfirmed)
}

export interface Project {
  id: Id;
  name: string;
  start?: string;
  end?: string;
  description?: string;
  tech?: string[];
  link?: string;
  source?: "manual" | "github" | "linkedin" | "cv";
}

export type SkillCategory = "hard" | "soft" | "tool" | "language";

export interface Skill {
  id: Id;
  name: string;
  category?: SkillCategory;
  level?: string;
  years?: number;
}

export interface Education {
  id: Id;
  institution: string;
  qualification?: string;
  start?: string;
  end?: string;
  grade?: string;
  highlights?: string;
}

export interface Certification {
  id: Id;
  name: string;
  issuer?: string;
  date?: string;
  expiry?: string;
  url?: string;
}

export type ExtraType = "award" | "publication" | "volunteering" | "talk" | "language";

export interface Extra {
  id: Id;
  type: ExtraType;
  text: string;
  date?: string;
}

export interface Profile {
  id: Id;
  name: string;
  headline?: string;
  summary?: string;
  contact: Contact;
  roles: Role[];
  achievements: Achievement[];
  projects: Project[];
  skills: Skill[];
  education: Education[];
  certifications: Certification[];
  extras: Extra[];
  updatedAt?: string;
}

export interface ParsedListing {
  title: string;
  company?: string;
  seniority: "junior" | "mid" | "senior" | "lead" | "unknown";
  mustHave: string[]; // requirement keywords
  niceToHave: string[];
  keywords: string[]; // all keywords, ordered by importance
  language: string; // ISO 639-1 guess
}

export type MatchStatus = "met" | "partial" | "missing";

export interface RequirementMatch {
  keyword: string;
  importance: "must" | "nice";
  status: MatchStatus;
  evidenceIds: Id[];
}

export interface SelectedItem {
  achievementId: Id;
  original: string;
  text: string; // possibly reworded
  reworded: boolean;
  score: number;
  matched: string[]; // requirement keywords this item covers ("why picked")
}

export interface SelectedRole {
  role: Role;
  items: SelectedItem[];
}

export interface TailoredCv {
  profileName: string;
  headline?: string;
  summary?: string;
  contact: Contact;
  roles: SelectedRole[];
  projects: Project[];
  skills: string[];
  education: Education[];
  certifications: Certification[];
  extras: Extra[];
  listing: ParsedListing;
  fit: { score: number; matches: RequirementMatch[] };
  ats: AtsReport;
  language: string;
  template: TemplateId;
  aiStatus: "reworded" | "original" | "unavailable" | "capped";
}

export interface AtsReport {
  plainText: string;
  coverage: number; // 0-100
  found: string[];
  missing: string[];
  warnings: string[];
}

export type TemplateId = "classic" | "modern" | "compact";

export function emptyProfile(): Profile {
  return {
    id: crypto.randomUUID(),
    name: "",
    contact: {},
    roles: [],
    achievements: [],
    projects: [],
    skills: [],
    education: [],
    certifications: [],
    extras: [],
  };
}

export const newId = () => crypto.randomUUID();
