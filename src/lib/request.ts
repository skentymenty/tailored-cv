import "server-only";
import { headers } from "next/headers";
import { currentUserId } from "./supabase/server";

/** Stable subject for rate limiting: the signed-in user, else the client IP. */
export async function quotaSubject(): Promise<string> {
  const uid = await currentUserId();
  if (uid) return `u:${uid}`;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

/** Best-effort fetch of a job listing page, stripped to text. Only http(s), public hosts. */
export async function fetchListingText(url: string): Promise<string> {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw new Error("bad_url");
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[::1\])/.test(u.hostname)) throw new Error("bad_url");
  const res = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 (compatible; TailoredCV/0.1)" }, signal: AbortSignal.timeout(8000), redirect: "follow" });
  if (!res.ok) throw new Error("fetch_failed");
  const html = (await res.text()).slice(0, 600_000);
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|br|tr|section|ul|ol)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim()
    .slice(0, 30_000);
}
