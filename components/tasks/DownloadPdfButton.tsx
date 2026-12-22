"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import * as Sentry from "@sentry/nextjs";
import { getTaskPdfData } from "@/lib/actions/task-pdf";

interface Props {
  title: string;
  hallTitle: string;
  fileName: string;
  label: string;
  busyLabel: string;
  errorLabel: string;
}

export function DownloadPdfButton({
  title,
  hallTitle,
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
      doc.setFontSize(14);
      doc.text(title, 14, 14);
      // Drop the trailing "Other" column when nobody has an other duty.
      const hasOther = data.rows.some((r) => r[r.length - 1]);
      const cut = (r: string[]) => (hasOther ? r : r.slice(0, -1));
      autoTable(doc, {
        head: [cut(data.head)],
        body: data.rows.map(cut),
        startY: 20,
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles: { fillColor: [40, 40, 40] },
      });
      if (data.extra.length) {
        const y = (doc as unknown as { lastAutoTable: { finalY: number } })
          .lastAutoTable.finalY;
        doc.setFontSize(11);
        doc.text(hallTitle, 14, y + 10);
        autoTable(doc, {
          body: data.extra,
          startY: y + 13,
          styles: { fontSize: 8, cellPadding: 1.5 },
        });
      }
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
