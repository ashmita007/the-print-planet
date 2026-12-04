"""Phone checks for public enquiry forms. Mirrors frontend/src/lib/phone.ts; keep the two in step."""
import re

_TRUNK_PREFIX = re.compile(r'^(91|0)(?=\d{10}$)')
_INDIAN_MOBILE = re.compile(r'^[6-9]\d{9}$')


def normalize_indian_mobile(value: str) -> str:
    """Digits only, with a leading +91 / 91 / 0 trunk prefix removed from a 10-digit number."""
    return _TRUNK_PREFIX.sub('', re.sub(r'\D', '', value or ''))


def _longest_run(digits: str, step: int) -> int:
    """Longest stretch where each digit is `step` more (mod 10) than the one before: 0 same, 1 up, 9 down."""
    best = run = 1
    for prev, cur in zip(digits, digits[1:]):
        run = run + 1 if (int(cur) - int(prev)) % 10 == step else 1
        best = max(best, run)
    return best


def looks_fake_mobile(digits: str) -> bool:
    """True for numbers typed to get past a form: 9999999999, 9000000001, 9876543210, 9898989898."""
    if len(set(digits)) <= 2:
        return True
    if _longest_run(digits, 0) >= 6:
        return True
    if _longest_run(digits, 1) >= 7 or _longest_run(digits, 9) >= 7:
        return True
    return any(all(d == digits[i % period] for i, d in enumerate(digits)) for period in (2, 3, 4, 5))


def is_indian_mobile(value: str) -> bool:
    return bool(_INDIAN_MOBILE.match(normalize_indian_mobile(value)))
