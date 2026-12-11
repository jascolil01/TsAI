"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { normalizeMachineCode } from "@/lib/codes";
import { extractMachineCode } from "@/lib/qr";

type CameraState = "starting" | "scanning" | "found" | "denied" | "no-camera" | "insecure" | "error";

const CAMERA_MESSAGES: Partial<Record<CameraState, string>> = {
  denied:
    "TsAI isn't allowed to use the camera. On iPad: Settings → Apps → Safari → Camera → Allow, then reload this page. You can also type the code printed under the QR code.",
  "no-camera": "No camera found on this device. Type the code printed under the QR code instead.",
  insecure: "The camera only works when the app is opened over https://. Type the code instead.",
  error: "The camera couldn't start. Type the code printed under the QR code instead.",
};

export function Scanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<CameraState>("starting");
  const [notOurs, setNotOurs] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      // Defer so the state change happens after this effect, not during it.
      queueMicrotask(() => setCamera("insecure"));
      return;
    }

    let cancelled = false;
    let scanner: import("qr-scanner").default | null = null;
    let handled = false;

    (async () => {
      const { default: QrScanner } = await import("qr-scanner");
      if (cancelled) return;
      scanner = new QrScanner(
        video,
        (result) => {
          if (handled) return;
          const code = extractMachineCode(result.data);
          if (!code) {
            setNotOurs(true);
            return;
          }
          handled = true;
          setCamera("found");
          scanner?.stop();
          router.push(`/m/${code}`);
        },
        {
          returnDetailedScanResult: true,
          preferredCamera: "environment",
          highlightScanRegion: true,
          highlightCodeOutline: true,
          maxScansPerSecond: 8,
        },
      );
      try {
        await scanner.start();
        if (!cancelled) setCamera("scanning");
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof Error ? error.name : String(error);
        if (/NotAllowed|Permission/i.test(name)) setCamera("denied");
        else if (/NotFound|Camera not found/i.test(name)) setCamera("no-camera");
        else setCamera("error");
      }
    })();

    return () => {
      cancelled = true;
      scanner?.destroy();
    };
  }, [router]);

  function lookUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = String(new FormData(event.currentTarget).get("code") ?? "");
    const code = normalizeMachineCode(raw);
    if (!code) {
      setCodeError("Codes are 8 letters and numbers, like ABCD-2345.");
      return;
    }
    setCodeError(null);
    router.push(`/m/${code}`);
  }

  const cameraMessage = CAMERA_MESSAGES[camera];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-black">
        {/* Square viewfinder; the scanner library draws the target box over it. */}
        <video
          ref={videoRef}
          className="aspect-square w-full object-cover"
          muted
          playsInline
          aria-label="Camera view"
        />
        {camera === "starting" ? (
          <p className="absolute inset-0 flex items-center justify-center text-white/80">Starting camera…</p>
        ) : null}
        {camera === "found" ? (
          <p className="absolute inset-0 flex items-center justify-center bg-black/60 text-lg font-medium text-white">
            Label found. Opening machine…
          </p>
        ) : null}
        {cameraMessage ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface p-6 text-center text-fg">
            <p>{cameraMessage}</p>
          </div>
        ) : null}
      </div>

      {notOurs && camera === "scanning" ? (
        <Notice tone="danger">That QR code isn&apos;t a TsAI machine label. Try the label on the machine.</Notice>
      ) : null}

      <form onSubmit={lookUp} className="space-y-3">
        <Field
          label="Or type the code from the label"
          htmlFor="code"
          hint="It's printed under the QR code, like ABCD-2345."
          errors={codeError ? [codeError] : undefined}
        >
          <div className="flex gap-2">
            <Input
              id="code"
              name="code"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="ABCD-2345"
              className="font-mono uppercase"
              aria-invalid={codeError ? true : undefined}
              aria-describedby={codeError ? "code-error" : undefined}
            />
            <Button type="submit">Open</Button>
          </div>
        </Field>
      </form>
    </div>
  );
}
