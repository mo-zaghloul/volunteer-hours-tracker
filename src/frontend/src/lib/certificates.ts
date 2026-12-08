/** Codes are printed in upper case (VHT-XXXX-XXXX); people may type them in any case. */
export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Link an employer can open without an account (VHT-55). */
export function verificationLink(origin: string, code: string): string {
  return `${origin}/#/verify?code=${encodeURIComponent(normalizeCode(code))}`;
}
