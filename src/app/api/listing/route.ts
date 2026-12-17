import { NextResponse } from "next/server";
import { parseListing } from "@/lib/engine/listing";
import { fetchListingText } from "@/lib/request";

// Decodes a listing (code only, no AI) so the user can see requirements before generating.
export async function POST(req: Request) {
  const { text, url } = (await req.json()) as { text?: string; url?: string };
  let body = text?.trim() ?? "";
  if (!body && url) {
    try {
      body = await fetchListingText(url);
    } catch {
      return NextResponse.json({ error: "listing_fetch_failed" }, { status: 422 });
    }
  }
  if (body.length < 40) return NextResponse.json({ error: "listing_too_short" }, { status: 400 });
  return NextResponse.json({ listing: parseListing(body), text: body });
}
