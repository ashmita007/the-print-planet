import test from "node:test";
import assert from "node:assert";
import { indianMobileError, looksFakeMobile, normalizeIndianMobile } from "../src/lib/phone.ts";

test("normalizes +91, 91 and 0 prefixes", () => {
  assert.equal(normalizeIndianMobile("+91 97418 26530"), "9741826530");
  assert.equal(normalizeIndianMobile("919741826530"), "9741826530");
  assert.equal(normalizeIndianMobile("09741826530"), "9741826530");
});

test("accepts real-looking mobiles", () => {
  for (const n of ["9741808034", "+91 97418 26530", "8197253406", "6362917048", "9845012345"]) {
    assert.equal(indianMobileError(n), "", n);
  }
});

test("rejects wrong length or start digit", () => {
  for (const n of ["", "12345", "5741826530", "97418265301", "1234567890"]) {
    assert.notEqual(indianMobileError(n), "", n);
  }
});

test("flags typed-to-get-past numbers", () => {
  for (const n of [
    "9999999999",
    "9000000001",
    "9876543210",
    "9123456789",
    "6789012345",
    "9898989898",
    "9879879879",
    "9999988888",
    "9876598765",
  ]) {
    assert.equal(looksFakeMobile(n), true, n);
    assert.notEqual(indianMobileError(n), "", n);
  }
});
