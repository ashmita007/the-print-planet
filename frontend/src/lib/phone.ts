// Indian mobile checks for lead forms. Mirrors backend/apps/enquiries/validators.py; keep the two in step.

/** Digits only, with a leading +91 / 91 / 0 trunk prefix removed from a 10-digit number. */
export function normalizeIndianMobile(input: string): string {
  return input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
}

/** Longest stretch where each digit is `step` more (mod 10) than the one before: 0 same, 1 up, 9 down. */
function longestRun(digits: string, step: number): number {
  let best = 1;
  let run = 1;
  for (let i = 1; i < digits.length; i++) {
    // Mod 10 so counting that wraps (…7890123) still counts as one run.
    run = (Number(digits[i]) - Number(digits[i - 1]) + 10) % 10 === step ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * True for numbers people type to get past a form: one digit repeated (9999999999), long
 * runs of one digit (9000000001), counting up or down (9876543210, 9123456789), short
 * repeating patterns (9898989898, 9879879879) or two or fewer different digits.
 */
export function looksFakeMobile(digits: string): boolean {
  if (new Set(digits).size <= 2) return true;
  if (longestRun(digits, 0) >= 6) return true;
  if (longestRun(digits, 1) >= 7 || longestRun(digits, 9) >= 7) return true;
  for (const period of [2, 3, 4, 5]) {
    if ([...digits].every((d, i) => d === digits[i % period])) return true;
  }
  return false;
}

/** Error message for a mobile field, or "" when the number is a plausible Indian mobile. */
export function indianMobileError(input: string): string {
  const digits = normalizeIndianMobile(input);
  if (!/^[6-9]\d{9}$/.test(digits)) return "Please enter a valid 10-digit mobile number.";
  if (looksFakeMobile(digits)) return "Please enter your real mobile number so we can send prices.";
  return "";
}
