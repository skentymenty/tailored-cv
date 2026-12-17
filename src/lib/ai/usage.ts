import "server-only";
import { getServiceClient } from "../supabase/server";

// Free-tier daily cap on AI calls, per signed-in user or per IP.
export const FREE_DAILY_CAP = parseInt(process.env.FREE_DAILY_AI_CAP ?? "30", 10);
export const FREE_DAILY_CV_CAP = parseInt(process.env.FREE_DAILY_CV_CAP ?? "5", 10);

const memory = new Map<string, number>();

function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Records one use of `kind` and returns true if the caller is still under the cap.
 * Uses the ai_usage table when Supabase is configured, else an in-memory counter.
 */
export async function takeQuota(subject: string, kind: "cv" | "chat"): Promise<boolean> {
  const cap = kind === "cv" ? FREE_DAILY_CV_CAP : FREE_DAILY_CAP;
  const key = `${today()}:${kind}:${subject}`;
  const sb = getServiceClient();
  if (sb) {
    const { data, error } = await sb.rpc("take_ai_quota", { p_subject: subject, p_kind: kind, p_day: today(), p_cap: cap });
    if (!error) return data === true;
    // Fall through to memory if the RPC is missing.
  }
  const n = memory.get(key) ?? 0;
  if (n >= cap) return false;
  memory.set(key, n + 1);
  return true;
}
