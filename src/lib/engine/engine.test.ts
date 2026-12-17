import { describe, expect, it } from "vitest";
import type { Profile } from "../types";
import { parseListing } from "./listing";
import { tailor } from "./tailor";
import { verifyRewrite } from "./verify";

const LISTING = `Senior Frontend Engineer
Acme Payments is hiring in London.

What you'll do:
- Build our checkout with React and TypeScript
- Work with product and design

Requirements:
- 5+ years of experience with React and TypeScript
- Experience with Node.js and REST APIs
- Strong communication and stakeholder management

Nice to have:
- GraphQL
- AWS
`;

const profile: Profile = {
  id: "p1",
  name: "Alex Doe",
  contact: { email: "alex@example.com" },
  roles: [
    { id: "r1", employer: "Shopco", title: "Frontend Developer", start: "2021-03" },
    { id: "r2", employer: "Webby", title: "Junior Developer", start: "2018-01", end: "2021-02" },
  ],
  achievements: [
    { id: "a1", roleId: "r1", text: "Rebuilt the checkout in React and TypeScript, lifting conversion by 12%" },
    { id: "a2", roleId: "r1", text: "Organised the office party" },
    { id: "a3", roleId: "r1", text: "Presented the roadmap to stakeholders every quarter" },
    { id: "a4", roleId: "r2", text: "Built REST APIs in Node.js for 3 internal tools" },
    { id: "a5", roleId: "r2", text: "Fixed bugs" },
  ],
  projects: [],
  skills: [
    { id: "s1", name: "React" },
    { id: "s2", name: "TypeScript" },
    { id: "s3", name: "Photoshop" },
  ],
  education: [],
  certifications: [],
  extras: [],
};

describe("parseListing", () => {
  it("finds title, seniority and requirement sections", () => {
    const l = parseListing(LISTING);
    expect(l.title).toBe("Senior Frontend Engineer");
    expect(l.seniority).toBe("senior");
    expect(l.mustHave.map((s) => s.toLowerCase())).toEqual(expect.arrayContaining(["react", "typescript", "node.js"]));
    expect(l.niceToHave.map((s) => s.toLowerCase())).toEqual(expect.arrayContaining(["graphql", "aws"]));
    expect(l.language).toBe("en");
  });

  it("detects Greek", () => {
    expect(parseListing("Προγραμματιστής\nΑπαιτήσεις:\n- Εμπειρία σε Python").language).toBe("el");
  });
});

describe("tailor", () => {
  it("picks relevant items first and explains why", () => {
    const cv = tailor(profile, parseListing(LISTING), { language: "en", template: "classic", now: new Date("2026-12-01") });
    const first = cv.roles[0];
    expect(first.role.id).toBe("r1");
    expect(first.items[0].achievementId).toBe("a1");
    expect(first.items[0].matched.map((m) => m.toLowerCase())).toEqual(expect.arrayContaining(["react", "typescript"]));
    expect(cv.roles.flatMap((r) => r.items).some((i) => i.achievementId === "a2")).toBe(false);
    expect(cv.skills[0]).not.toBe("Photoshop");
    expect(cv.fit.score).toBeGreaterThan(40);
    expect(cv.fit.matches.find((m) => m.keyword.toLowerCase() === "graphql")?.status).toBe("missing");
    expect(cv.ats.plainText).toContain("EXPERIENCE");
    expect(cv.ats.coverage).toBeGreaterThan(0);
  });
});

describe("verifyRewrite", () => {
  it("accepts faithful rewording", () => {
    expect(verifyRewrite("Rebuilt checkout in React, conversion up 12%", "Rebuilt the React checkout, raising conversion by 12%", "").ok).toBe(true);
  });
  it("rejects invented numbers and tools", () => {
    const r = verifyRewrite("Rebuilt checkout in React", "Rebuilt checkout in React and Kubernetes for 2M users", "");
    expect(r.ok).toBe(false);
    expect(r.problems).toEqual(expect.arrayContaining(["number:2", "term:Kubernetes"]));
  });
});
