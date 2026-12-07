import { test } from "node:test";
import assert from "node:assert/strict";
import { posthogConfig } from "../src/lib/posthog.ts";

test("missing or malformed key keeps PostHog off", () => {
  assert.equal(posthogConfig(undefined, undefined), null);
  assert.equal(posthogConfig("", "https://us.i.posthog.com"), null);
  assert.equal(posthogConfig("phc_abc');alert(1);//", undefined), null);
  assert.equal(posthogConfig("abc123", undefined), null);
});

test("valid key uses the chosen cloud host", () => {
  assert.deepEqual(posthogConfig(" phc_Ab12 ", "https://eu.i.posthog.com/"), { key: "phc_Ab12", host: "https://eu.i.posthog.com" });
  assert.deepEqual(posthogConfig("phc_Ab12", undefined), { key: "phc_Ab12", host: "https://us.i.posthog.com" });
});

test("unknown host falls back to US Cloud", () => {
  assert.deepEqual(posthogConfig("phc_Ab12", "https://evil.example"), { key: "phc_Ab12", host: "https://us.i.posthog.com" });
});
