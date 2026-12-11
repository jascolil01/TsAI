/**
 * Machine label codes: 8 characters, printed under the QR code so a tech can
 * type it if the camera can't read the label. The alphabet leaves out
 * characters that are easy to confuse on a dirty label (0/O, 1/I/L).
 */

export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 8;

const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

export function generateMachineCode(): string {
  const out: string[] = [];
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % CODE_ALPHABET.length);
  while (out.length < CODE_LENGTH) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const b of bytes) {
      if (b < limit && out.length < CODE_LENGTH) out.push(CODE_ALPHABET[b % CODE_ALPHABET.length]);
    }
  }
  return out.join("");
}

/** Uppercases and strips spaces/dashes. Returns null if it isn't a valid code. */
export function normalizeMachineCode(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[\s-]/g, "");
  return CODE_PATTERN.test(cleaned) ? cleaned : null;
}

/** "ABCD2345" -> "ABCD-2345" for printing and display. */
export function formatMachineCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
