import { describe, expect, it, vi } from "vitest";
import type { jsPDF } from "jspdf";
import { drawTaskPdf, LOGO_HEIGHT } from "./draw-pdf";
import type { PdfData } from "@/lib/task-pdf";

const data: PdfData = {
  title: "Title",
  subtitle: "Subtitle",
  updated: "Updated",
  downloaded: "Downloaded",
  hallTitle: "Hall duty",
  notes: ["n1", "n2"],
  head: ["Home", "Date"],
  rows: [
    {
      cells: [
        { text: "A" },
        { text: "Sun", rowSpan: 2, bold: true, shade: true },
      ],
      band: false,
      rule: "day",
    },
    { cells: [{ text: "B" }], band: true, rule: "slot" },
    { cells: [{ text: "C" }], band: false, rule: null },
  ],
  extra: [],
};

function draw(
  d: PdfData = data,
  logo: { url: string; w: number } | null = null,
) {
  const doc = {
    addImage: vi.fn(),
    setFont: vi.fn(),
    setFontSize: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    text: vi.fn(),
    internal: { pageSize: { getWidth: () => 297 } },
    lastAutoTable: { finalY: 100 },
  };
  const autoTable = vi.fn();
  drawTaskPdf(doc as unknown as jsPDF, autoTable, d, logo);
  return { doc, autoTable };
}

/** Runs the table's didDrawCell hook for a body row and returns the line it drew. */
function ruleDrawn(rowIndex: number, section = "body") {
  const { doc, autoTable } = draw();
  const hook = autoTable.mock.calls[0][1].didDrawCell;
  hook({
    section,
    row: { index: rowIndex },
    cell: { x: 10, y: 50, width: 30 },
  });
  return doc;
}

describe("drawTaskPdf", () => {
  it("puts the heading beside the logo and the timestamps at the right edge", () => {
    const logo = { url: "data:image/png;base64,xx", w: 11 };
    const { doc } = draw(data, logo);
    expect(doc.addImage).toHaveBeenCalledWith(
      logo.url,
      "PNG",
      14,
      10,
      11,
      LOGO_HEIGHT,
    );
    expect(doc.text).toHaveBeenCalledWith("Title", 14 + 11 + 5, 16);
    expect(doc.text).toHaveBeenCalledWith("Updated", 283, 14, {
      align: "right",
    });
    expect(doc.text).toHaveBeenCalledWith("Downloaded", 283, 18, {
      align: "right",
    });
  });

  it("starts the heading at the margin and skips the empty updated line without a logo", () => {
    const { doc } = draw({ ...data, updated: null });
    expect(doc.addImage).not.toHaveBeenCalled();
    expect(doc.text).toHaveBeenCalledWith("Title", 14, 16);
    expect(doc.text).not.toHaveBeenCalledWith(
      "Updated",
      expect.anything(),
      expect.anything(),
      expect.anything(),
    );
  });

  it("prints each note and starts the table below them", () => {
    const { doc, autoTable } = draw();
    const noteY = 10 + LOGO_HEIGHT + 5;
    expect(doc.text).toHaveBeenCalledWith("n1", 14, noteY);
    expect(doc.text).toHaveBeenCalledWith("n2", 14, noteY + 3.5);
    expect(autoTable.mock.calls[0][1].startY).toBe(noteY + 2 * 3.5);
  });

  it("passes merged cells with their span and shading", () => {
    const { autoTable } = draw();
    const { head, body } = autoTable.mock.calls[0][1];
    expect(head).toEqual([["Home", "Date"]]);
    expect(body[0][1]).toMatchObject({
      content: "Sun",
      rowSpan: 2,
      styles: { fillColor: [235, 235, 235], fontStyle: "bold", valign: "top" },
    });
    // Banded row, then a plain one; a covered cell is simply absent.
    expect(body[1]).toHaveLength(1);
    expect(body[1][0].styles.fillColor).toEqual([245, 245, 245]);
    expect(body[2][0].styles.fillColor).toBe(255);
    expect(body[2][0].styles.valign).toBe("middle");
  });

  it("draws a heavy rule above a new day and a light one above a new slot", () => {
    const day = ruleDrawn(0);
    expect(day.setLineWidth).toHaveBeenCalledWith(0.4);
    expect(day.line).toHaveBeenCalledWith(10, 50, 40, 50);
    const slot = ruleDrawn(1);
    expect(slot.setLineWidth).toHaveBeenCalledWith(0.2);
    expect(slot.line).toHaveBeenCalledOnce();
  });

  it("draws no rule inside a slot or in the header", () => {
    expect(ruleDrawn(2).line).not.toHaveBeenCalled();
    expect(ruleDrawn(0, "head").line).not.toHaveBeenCalled();
  });

  it("adds the hall-duty list below the table when there is one", () => {
    expect(draw().autoTable).toHaveBeenCalledTimes(1);
    const { doc, autoTable } = draw({
      ...data,
      extra: [["Sat", "09:00", "Orla"]],
    });
    expect(doc.text).toHaveBeenCalledWith("Hall duty", 14, 110);
    expect(autoTable).toHaveBeenCalledTimes(2);
    expect(autoTable.mock.calls[1][1]).toMatchObject({
      body: [["Sat", "09:00", "Orla"]],
      startY: 113,
    });
  });
});
