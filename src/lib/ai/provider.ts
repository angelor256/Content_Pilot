import "server-only";
import type { AiConfig } from "./provider-core";

export { ProviderError, runStructuredChat, type AiConfig } from "./provider-core";

/** Reads the provider key from the server environment. Returns null when AI isn't configured. */
export function getAiConfig(): AiConfig | null {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || (process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "openai")) return null;
  return { apiKey, model: process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4o-mini" };
}
