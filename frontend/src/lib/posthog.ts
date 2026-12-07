const PROJECT_KEY = /^phc_[A-Za-z0-9]+$/;
const HOSTS = new Set(["https://us.i.posthog.com", "https://eu.i.posthog.com"]);

/**
 * Validates the PostHog project key and ingest host before they are written into an inline script.
 * Returns null (PostHog stays off) for a missing or malformed key; an unknown host falls back to US Cloud.
 */
export function posthogConfig(key: string | undefined, host: string | undefined) {
  const k = (key || "").trim();
  if (!PROJECT_KEY.test(k)) return null;
  const h = (host || "").trim().replace(/\/+$/, "");
  return { key: k, host: HOSTS.has(h) ? h : "https://us.i.posthog.com" };
}
