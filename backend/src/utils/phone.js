/**
 * Normalize Pakistani mobile and landline numbers to a canonical E.164-like format (+92...).
 * Accepts: 03001234567, 0300-1234567, +923001234567, 923001234567, 00923001234567,
 * as well as Pakistani landline numbers like 0551234567 / +92551234567.
 */
export const normalizePakistanPhone = (raw) => {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/[\s()-]/g, "");
  if (!cleaned) return null;

  let digits = cleaned;
  if (digits.startsWith("+")) {
    digits = digits.slice(1);
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (!/^\d+$/.test(digits)) return null;

  if (digits.startsWith("92")) {
    const rest = digits.slice(2);
    if (/^3\d{9}$/.test(rest) || /^[2456789]\d{8,9}$/.test(rest)) {
      return `+92${rest}`;
    }
    return null;
  }

  if (digits.startsWith("0")) {
    const rest = digits.slice(1);
    if (/^3\d{9}$/.test(rest) || /^[2456789]\d{8,9}$/.test(rest)) {
      return `+92${rest}`;
    }
    return null;
  }

  // Allow bare 3XXXXXXXXX (10-digit mobile without leading 0)
  if (/^3\d{9}$/.test(digits)) {
    return `+92${digits}`;
  }

  return null;
};

export const isValidPakistanPhone = (raw) => normalizePakistanPhone(raw) !== null;
