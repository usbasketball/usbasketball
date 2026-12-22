"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import * as Sentry from "@sentry/nextjs";
import { getTaskPdfData } from "@/lib/actions/task-pdf";
import { drawTaskPdf, LOGO_HEIGHT } from "@/components/tasks/draw-pdf";

interface Props {
  fileName: string;
  label: string;
  busyLabel: string;
  errorLabel: string;
}

/** The club logo as a data URL with its width at `LOGO_HEIGHT`; null when it cannot be loaded (the PDF is made without it). */
async function loadLogo() {
  try {
    const blob = await (await fetch("/us-logo-black.png")).blob();
    const url = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    const img = new Image();
    img.src = url;
    await img.decode();
    return { url, w: (img.naturalWidth / img.naturalHeight) * LOGO_HEIGHT };
  } catch {
    return null;
  }
}

export function DownloadPdfButton({
  fileName,
  label,
  busyLabel,
  errorLabel,
}: Props) {
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const data = await getTaskPdfData(locale);
      if (!data) throw new Error("no data");
      // Loaded on click so the PDF libraries stay out of the page bundle.
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF({ orientation: "landscape", format: "a4" });
      drawTaskPdf(doc, autoTable, data, await loadLogo());
      doc.save(fileName);
    } catch (e) {
      Sentry.captureException(e, { tags: { feature: "task-pdf" } });
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          {errorLabel}
        </span>
      )}
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="border border-line px-4 py-2 text-sm font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-paper enabled:cursor-pointer disabled:opacity-50"
      >
        {busy ? busyLabel : label}
      </button>
    </div>
  );
}
