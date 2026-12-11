import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Scanner } from "./scanner";

export const metadata: Metadata = { title: "Scan QR label" };

export default function ScanPage() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Scan a machine label"
        description="Point the camera at the QR code on the machine. It opens as soon as it reads the label."
      />
      <Scanner />
    </div>
  );
}
