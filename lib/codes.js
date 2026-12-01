import { randomInt } from "crypto";

/**
 * Builds identifiers such as ORD-20261129-K3FQ and RES-20261129-9C2B.
 * Uniqueness is still enforced by a unique index; callers retry on duplicates.
 */
export function generateReference(prefix, date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let index = 0; index < 4; index += 1) {
    suffix += alphabet[randomInt(0, alphabet.length)];
  }
  return `${prefix}-${year}${month}${day}-${suffix}`;
}
