import "server-only";
import QRCode from "qrcode";

/**
 * QR code as an SVG string. Error correction "Q" lets a label still scan with
 * about a quarter of it dirty or scratched, which matters on a shop floor.
 */
export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "Q",
    margin: 0,
    color: { dark: "#000000", light: "#ffffff" },
  });
}
