// Parses LinkedIn's "Get a copy of your data" ZIP in the browser, so the file
// never leaves the user's device. Everything comes back as unconfirmed suggestions.
import JSZip from "jszip";
import Papa from "papaparse";
import type { Profile } from "../types";
import { newId } from "../types";

type Row = Record<string, string>;

const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

/** "Mar 2021" -> "2021-03"; "2021" -> "2021"; "" -> undefined */
export function linkedinDate(s?: string): string | undefined {
  if (!s?.trim()) return undefined;
  const m = s.trim().match(/^([A-Za-z]{3})[a-z]*\s+(\d{4})$/);
  if (m && MONTHS[m[1].toLowerCase()]) return `${m[2]}-${MONTHS[m[1].toLowerCase()]}`;
  const y = s.match(/(\d{4})/);
  return y ? y[1] : s.trim();
}

function parseCsv(text: string): Row[] {
  // Some exports start with a "Notes:" preamble before the header row.
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerIdx = lines.findIndex((l) => l.includes(",") && !/^notes:/i.test(l) && !/^"?notes/i.test(l));
  const body = lines.slice(Math.max(headerIdx, 0)).join("\n");
  const res = Papa.parse<Row>(body, { header: true, skipEmptyLines: true });
  return res.data;
}

function splitDescription(desc?: string): string[] {
  if (!desc?.trim()) return [];
  return desc
    .split(/\r?\n|(?:^|\s)[•·▪\-–]\s+/)
    .map((s) => s.replace(/^[•·▪\-–*]\s*/, "").trim())
    .filter((s) => s.length > 3);
}

export interface ImportSummary {
  profile: Partial<Profile> & Pick<Profile, "roles" | "achievements" | "skills" | "education" | "certifications" | "projects" | "extras">;
  filesFound: string[];
}

export async function parseLinkedinZip(file: Blob): Promise<ImportSummary> {
  const zip = await JSZip.loadAsync(file);
  const read = async (name: string): Promise<Row[]> => {
    const entry = Object.values(zip.files).find((f) => f.name.split("/").pop()?.toLowerCase() === name.toLowerCase());
    if (!entry) return [];
    return parseCsv(await entry.async("string"));
  };

  const [profileRows, positions, education, skills, certs, projects, languages, emails] = await Promise.all([
    read("Profile.csv"),
    read("Positions.csv"),
    read("Education.csv"),
    read("Skills.csv"),
    read("Certifications.csv"),
    read("Projects.csv"),
    read("Languages.csv"),
    read("Email Addresses.csv"),
  ]);

  const filesFound = Object.values(zip.files).map((f) => f.name).filter((n) => n.endsWith(".csv"));
  const p = profileRows[0] ?? {};
  const out: ImportSummary["profile"] = {
    name: [p["First Name"], p["Last Name"]].filter(Boolean).join(" ") || undefined,
    headline: p["Headline"] || undefined,
    summary: p["Summary"] || undefined,
    contact: {
      email: emails.find((e) => e["Primary"] === "Yes")?.["Email Address"] ?? emails[0]?.["Email Address"],
      location: p["Geo Location"] || undefined,
      links: (p["Websites"] ?? "").split(/[,\s]+/).filter((u) => u.startsWith("http")),
    },
    roles: [],
    achievements: [],
    skills: [],
    education: [],
    certifications: [],
    projects: [],
    extras: [],
  };

  for (const r of positions) {
    if (!r["Company Name"] && !r["Title"]) continue;
    const roleId = newId();
    out.roles.push({
      id: roleId,
      employer: r["Company Name"] ?? "",
      title: r["Title"] ?? "",
      location: r["Location"] || undefined,
      start: linkedinDate(r["Started On"]),
      end: linkedinDate(r["Finished On"]),
    });
    for (const text of splitDescription(r["Description"])) out.achievements.push({ id: newId(), roleId, text, verified: false });
  }
  for (const r of education) {
    if (!r["School Name"]) continue;
    out.education.push({
      id: newId(),
      institution: r["School Name"],
      qualification: r["Degree Name"] || undefined,
      start: linkedinDate(r["Start Date"]),
      end: linkedinDate(r["End Date"]),
      highlights: [r["Notes"], r["Activities"]].filter(Boolean).join(" ") || undefined,
    });
  }
  for (const r of skills) if (r["Name"]) out.skills.push({ id: newId(), name: r["Name"] });
  for (const r of certs) {
    if (!r["Name"]) continue;
    out.certifications.push({ id: newId(), name: r["Name"], issuer: r["Authority"] || undefined, date: linkedinDate(r["Started On"]), url: r["Url"] || undefined });
  }
  for (const r of projects) {
    if (!r["Title"]) continue;
    out.projects.push({ id: newId(), name: r["Title"], description: r["Description"] || undefined, link: r["Url"] || undefined, start: linkedinDate(r["Started On"]), end: linkedinDate(r["Finished On"]), source: "linkedin" });
  }
  for (const r of languages) {
    if (!r["Name"]) continue;
    out.extras.push({ id: newId(), type: "language", text: [r["Name"], r["Proficiency"]].filter(Boolean).join(": ") });
  }
  return { profile: out, filesFound };
}
