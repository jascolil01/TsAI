import { normalizeMachineCode } from "./codes";

/** The URL a machine's QR label points to. Kept short so the QR stays easy to scan. */
export function machineLabelUrl(appUrl: string, code: string): string {
  return `${appUrl.replace(/\/+$/, "")}/m/${code}`;
}

/**
 * Pulls a machine code out of whatever a QR scan returned. Accepts a label URL
 * from any host (so labels printed from a test deployment still work) or a
 * bare code. Returns null for anything else.
 */
export function extractMachineCode(scanned: string): string | null {
  const text = scanned.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    const match = url.pathname.match(/^\/m\/([^/]+)\/?$/);
    return match ? normalizeMachineCode(decodeURIComponent(match[1])) : null;
  } catch {
    return normalizeMachineCode(text);
  }
}
