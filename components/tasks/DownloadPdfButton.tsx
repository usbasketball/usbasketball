"use client";

import { useState } from "react";
import type { PdfData } from "@/lib/task-pdf";

interface Props {
  data: PdfData;
  title: string;
  hallTitle: string;
  fileName: string;
  label: string;
}

export function DownloadPdfButton({
  data,
  title,
  hallTitle,
  fileName,
  label,
}: Props) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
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
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={busy}
      className="border border-line px-4 py-2 text-sm font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-paper disabled:opacity-50"
    >
      {label}
    </button>
  );
}
