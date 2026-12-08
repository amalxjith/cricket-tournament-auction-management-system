/**
 * Validates a player contact number string.
 * Supports Indian mobile numbers with optional +91 / 91 / 0 prefix (e.g. "+91 9876543210",
 * "9876543210", "+91-98765-43210") as well as standard E.164 international numbers.
 * Empty string is allowed so existing player records without a contact number remain valid.
 */
export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (!/^[+\d\s\-()]+$/.test(trimmed)) return false;
  const compact = trimmed.replace(/[\s\-()]/g, '');

  if (compact.startsWith('+91')) {
    return /^\+91[6-9]\d{9}$/.test(compact);
  }
  if (compact.startsWith('91') && compact.length === 12) {
    return /^91[6-9]\d{9}$/.test(compact);
  }
  if (compact.startsWith('0') && compact.length === 11) {
    return /^0[6-9]\d{9}$/.test(compact);
  }
  if (/^\d{10}$/.test(compact)) {
    return /^[6-9]\d{9}$/.test(compact);
  }
  return /^\+[1-9]\d{7,14}$/.test(compact);
}
