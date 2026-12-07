import test from "node:test";
import assert from "node:assert";
import { formatProductName } from "../src/lib/formatters.ts";

test("keeps a lone letter M as a letter, not the metre unit", () => {
  assert.strictEqual(formatProductName("Lens Envelopes (M Fold) - Plain"), "Lens Envelopes (M Fold) - Plain");
});

test("still formats one-letter units after a number", () => {
  assert.strictEqual(formatProductName("40 Inch x 100 M X 80 Gsm SUBLIMATION PAPER ROLL"), "40 Inch x 100 m x 80 GSM Sublimation Paper Roll");
  assert.strictEqual(formatProductName("Oval Fish Hook 5 G"), "Oval Fish Hook 5 g");
});
