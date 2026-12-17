import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { linkedinDate, parseLinkedinZip } from "./linkedin";
import { heuristicCvParse, mergeProfile } from "./merge";
import { emptyProfile } from "../types";

async function fakeExport() {
  const zip = new JSZip();
  zip.file("Profile.csv", "First Name,Last Name,Headline,Summary,Geo Location\nMaria,Example,CSM at Acme,I help customers succeed,Athens");
  zip.file(
    "Positions.csv",
    'Company Name,Title,Description,Location,Started On,Finished On\nAcme,Customer Success Manager,"• Led onboarding for 40 customers a quarter\n• Cut churn by 15%",Athens,Jan 2021,\nBeta,Account Manager,,,Mar 2017,Dec 2020',
  );
  zip.file("Skills.csv", "Name\nSalesforce\nNegotiation");
  zip.file("Education.csv", "School Name,Start Date,End Date,Notes,Degree Name,Activities\nUniversity of Athens,2012,2016,,BSc Economics,");
  zip.file("Email Addresses.csv", "Email Address,Confirmed,Primary,Updated On\nmaria@example.com,Yes,Yes,");
  return await zip.generateAsync({ type: "blob" });
}

describe("LinkedIn import", () => {
  it("converts dates", () => {
    expect(linkedinDate("Mar 2021")).toBe("2021-03");
    expect(linkedinDate("2019")).toBe("2019");
    expect(linkedinDate("")).toBeUndefined();
  });

  it("parses the data export into unconfirmed suggestions", async () => {
    const { profile } = await parseLinkedinZip(await fakeExport());
    expect(profile.name).toBe("Maria Example");
    expect(profile.contact?.email).toBe("maria@example.com");
    expect(profile.roles).toHaveLength(2);
    expect(profile.roles[0].start).toBe("2021-01");
    expect(profile.roles[0].end).toBeUndefined();
    expect(profile.achievements.map((a) => a.text)).toEqual(["Led onboarding for 40 customers a quarter", "Cut churn by 15%"]);
    expect(profile.achievements.every((a) => a.verified === false)).toBe(true);
    expect(profile.skills.map((s) => s.name)).toEqual(["Salesforce", "Negotiation"]);
    expect(profile.education[0].qualification).toBe("BSc Economics");
  });

  it("merges without duplicates", async () => {
    const { profile: patch } = await parseLinkedinZip(await fakeExport());
    const once = mergeProfile(emptyProfile(), patch);
    const twice = mergeProfile(once, patch);
    expect(twice.roles).toHaveLength(2);
    expect(twice.achievements).toHaveLength(2);
    expect(twice.skills).toHaveLength(2);
  });
});

describe("heuristic CV parse", () => {
  it("finds roles and bullets", () => {
    const p = heuristicCvParse("Maria Example\nmaria@example.com\nCustomer Success Manager - Acme  Jan 2021 - Present\n- Led onboarding\n- Cut churn by 15%");
    expect(p.contact?.email).toBe("maria@example.com");
    expect(p.roles?.[0].employer).toBe("Acme");
    expect(p.achievements).toHaveLength(2);
  });
});
