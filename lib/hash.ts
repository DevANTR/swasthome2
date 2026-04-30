/**
 * SHA-256 hex digest using Web Crypto. Used to hash 4-digit family-member PINs
 * before they are written to Firestore. PINs are NEVER stored or logged in
 * plaintext.
 */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export const DEFAULT_PIN = "1234";

/** Convenience: SHA-256 hash of the literal "1234". */
export async function defaultPinHash(): Promise<string> {
  return sha256Hex(DEFAULT_PIN);
}

/** Strict validator for a 4-digit numeric PIN. */
export function isValidPinFormat(pin: string): boolean {
  return /^[0-9]{4}$/.test(pin);
}
