import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Free tier runs on the small model; the paid tier (phase 3) switches to Sonnet.
export const FREE_MODEL = process.env.AI_MODEL_FREE ?? "claude-haiku-5-5";
export const PAID_MODEL = process.env.AI_MODEL_PAID ?? "claude-sonnet-5-5";

let client: Anthropic | null | undefined;

/** Returns null when no API key is configured, so callers fall back to code-only output. */
export function getClient(): Anthropic | null {
  if (client !== undefined) return client;
  client = process.env.ANTHROPIC_API_KEY ? new Anthropic({ maxRetries: 1, timeout: 45_000 }) : null;
  return client;
}

export class AiUnavailableError extends Error {
  constructor(public reason: "no_key" | "capped" | "error") {
    super(`AI unavailable: ${reason}`);
  }
}

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  nl: "Dutch",
  pl: "Polish",
  el: "Greek",
};
