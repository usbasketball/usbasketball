import type { jsPDF } from "jspdf";
import type autoTableFn from "jspdf-autotable";
import type { PdfData } from "@/lib/task-pdf";

/** Height of the club logo in the header, in mm. */
export const LOGO_HEIGHT = 16;

/** Draws the task schedule on `doc`: logo, heading, timestamps, the merged table and the hall-duty list. */
export function drawTaskPdf(
  doc: jsPDF,
  autoTable: typeof autoTableFn,
  data: PdfData,
  logo: { url: string; w: number } | null,
) {
  const left = 14;
  const top = 10;
  let textX = left;
  if (logo) {
    doc.addImage(logo.url, "PNG", left, top, logo.w, LOGO_HEIGHT);
    textX = left + logo.w + 5;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(data.title, textX, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(data.subtitle, textX, 22);
  doc.setFontSize(8);
  doc.setTextColor(110);
  const right = doc.internal.pageSize.getWidth() - left;
  if (data.updated) doc.text(data.updated, right, 14, { align: "right" });
  doc.text(data.downloaded, right, 18, { align: "right" });
  const noteY = top + LOGO_HEIGHT + 5;
  data.notes.forEach((n, i) => doc.text(n, left, noteY + i * 3.5));
  doc.setTextColor(0);
  autoTable(doc, {
    head: [data.head],
    body: data.rows.map((r) =>
      r.cells.map((c) => ({
        content: c.text,
        rowSpan: c.rowSpan,
        styles: {
          fillColor: c.shade ? [235, 235, 235] : r.band ? [245, 245, 245] : 255,
          fontStyle: c.bold ? "bold" : "normal",
          valign: c.rowSpan ? "top" : "middle",
        },
      })),
    ),
    startY: noteY + data.notes.length * 3.5,
    theme: "plain",
    styles: { fontSize: 7, cellPadding: 1.5, lineColor: 220, lineWidth: 0 },
    headStyles: { fillColor: [40, 40, 40], textColor: 255 },
    // A heavier rule above each new day, a lighter one above each new start time.
    didDrawCell: ({ section, row, cell }) => {
      const rule = section === "body" ? data.rows[row.index].rule : null;
      if (!rule) return;
      doc.setDrawColor(rule === "day" ? 90 : 170);
      doc.setLineWidth(rule === "day" ? 0.4 : 0.2);
      doc.line(cell.x, cell.y, cell.x + cell.width, cell.y);
    },
  });
  if (data.extra.length) {
    const y = (doc as unknown as { lastAutoTable: { finalY: number } })
      .lastAutoTable.finalY;
    doc.setFontSize(11);
    doc.text(data.hallTitle, left, y + 10);
    autoTable(doc, {
      body: data.extra,
      startY: y + 13,
      styles: { fontSize: 8, cellPadding: 1.5 },
    });
  }
}
