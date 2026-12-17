import { NextResponse } from "next/server";
import { parseListing } from "@/lib/engine/listing";
import { tailor } from "@/lib/engine/tailor";
import { rewordCv } from "@/lib/ai/features";
import { AiUnavailableError, getClient } from "@/lib/ai/client";
import { takeQuota } from "@/lib/ai/usage";
import { fetchListingText, quotaSubject } from "@/lib/request";
import type { Profile, TemplateId } from "@/lib/types";

export const maxDuration = 60;

interface Body {
  profile: Profile;
  listingText?: string;
  listingUrl?: string;
  language?: string;
  template?: TemplateId;
  reword?: boolean;
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 500_000) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const body = JSON.parse(raw) as Body;
  if (!body.profile || !Array.isArray(body.profile.achievements)) return NextResponse.json({ error: "bad_profile" }, { status: 400 });

  let text = body.listingText?.trim() ?? "";
  if (!text && body.listingUrl) {
    try {
      text = await fetchListingText(body.listingUrl);
    } catch {
      return NextResponse.json({ error: "listing_fetch_failed" }, { status: 422 });
    }
  }
  if (text.length < 40) return NextResponse.json({ error: "listing_too_short" }, { status: 400 });

  const listing = parseListing(text);
  const language = body.language ?? listing.language ?? "en";
  let cv = tailor(body.profile, listing, { language, template: body.template ?? "classic" });

  // The CV above is complete without AI. Rewording is a best-effort upgrade.
  if (body.reword !== false) {
    if (!getClient()) {
      cv = { ...cv, aiStatus: "unavailable" };
    } else if (!(await takeQuota(await quotaSubject(), "cv"))) {
      cv = { ...cv, aiStatus: "capped" };
    } else {
      try {
        cv = await rewordCv(cv, body.profile);
      } catch (err) {
        if (!(err instanceof AiUnavailableError)) console.error(err);
        cv = { ...cv, aiStatus: "unavailable" };
      }
    }
  }
  return NextResponse.json(cv);
}
