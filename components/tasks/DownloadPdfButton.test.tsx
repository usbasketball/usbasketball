// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "./dom";
import type { PdfData } from "@/lib/task-pdf";

const m = vi.hoisted(() => ({
  getData: vi.fn(),
  save: vi.fn(),
  text: vi.fn(),
  addImage: vi.fn(),
  autoTable: vi.fn(),
}));
vi.mock("@/lib/actions/task-pdf", () => ({ getTaskPdfData: m.getData }));
vi.mock("next-intl", () => ({ useLocale: () => "nl" }));
vi.mock("jspdf", () => ({
  jsPDF: vi.fn(function () {
    return {
      setFontSize: vi.fn(),
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      line: vi.fn(),
      addImage: m.addImage,
      internal: { pageSize: { getWidth: () => 297 } },
      text: m.text,
      save: m.save,
      lastAutoTable: { finalY: 100 },
    };
  }),
}));
vi.mock("jspdf-autotable", () => ({ default: m.autoTable }));

import { DownloadPdfButton } from "./DownloadPdfButton";

const props = {
  fileName: "plan.pdf",
  label: "Download PDF",
  busyLabel: "Generating…",
  errorLabel: "Could not create the PDF.",
};
const data: PdfData = {
  title: "US Basketball · Task schedule",
  subtitle: "Season 2026-2027 · second half",
  updated: "Last updated at 10 Jan",
  downloaded: "Downloaded at 11 Jan",
  hallTitle: "Hall duty",
  notes: ["Latest at example.com/tasks", "Be present 15 minutes before"],
  head: ["Home", "Date"],
  rows: [
    {
      cells: [{ text: "A" }, { text: "Sun", rowSpan: 2, bold: true }],
      band: false,
      rule: "day",
    },
    { cells: [{ text: "B" }], band: true, rule: null },
  ],
  extra: [],
};
const click = async (el: HTMLElement) => {
  await act(async () => el.querySelector("button")!.click());
};

describe("DownloadPdfButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // No logo in tests: the PDF must still be made without it.
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("builds and saves the PDF with the heading, timestamps and merged cells", async () => {
    m.getData.mockResolvedValue(data);
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(m.getData).toHaveBeenCalledWith("nl");
    expect(m.save).toHaveBeenCalledWith("plan.pdf");
    const drawn = m.text.mock.calls.map((c) => c[0]);
    expect(drawn).toEqual(
      expect.arrayContaining([
        data.title,
        data.subtitle,
        data.updated,
        data.downloaded,
        ...data.notes,
      ]),
    );
    const opts = m.autoTable.mock.calls[0][1];
    expect(opts.head).toEqual([["Home", "Date"]]);
    expect(opts.body[0][1]).toMatchObject({ content: "Sun", rowSpan: 2 });
    expect(opts.body[1]).toHaveLength(1);
    expect(m.addImage).not.toHaveBeenCalled();
    expect(m.autoTable).toHaveBeenCalledTimes(1);
    expect(el.querySelector("[role=alert]")).toBeNull();
  });

  it("adds the hall-duty list", async () => {
    m.getData.mockResolvedValue({ ...data, extra: [["Sat", "09:00", "Orla"]] });
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(m.autoTable).toHaveBeenCalledTimes(2);
    expect(m.text).toHaveBeenCalledWith("Hall duty", 14, 110);
  });

  it("shows an alert and re-enables the button when there is no data", async () => {
    m.getData.mockResolvedValue(null);
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(el.querySelector("[role=alert]")?.textContent).toBe(
      props.errorLabel,
    );
    expect(m.save).not.toHaveBeenCalled();
    expect(el.querySelector("button")!.disabled).toBe(false);
  });

  it("shows the busy label while generating", async () => {
    let finish!: (d: PdfData) => void;
    m.getData.mockReturnValue(new Promise((r) => (finish = r)));
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    const button = el.querySelector("button")!;
    expect(button.textContent).toBe("Generating…");
    expect(button.disabled).toBe(true);
    await act(async () => finish(data));
    expect(button.textContent).toBe("Download PDF");
  });

  it("clears an earlier error on the next attempt", async () => {
    m.getData.mockResolvedValueOnce(null).mockResolvedValueOnce(data);
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(el.querySelector("[role=alert]")).not.toBeNull();
    await click(el);
    expect(el.querySelector("[role=alert]")).toBeNull();
  });
});
