import crypto from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export const generateOrderNumber = (prefix = "WS") => {
  const year = new Date().getFullYear();
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `${prefix}-${year}-${code}`;
};

export const generateConfirmationToken = () => crypto.randomBytes(24).toString("hex");
