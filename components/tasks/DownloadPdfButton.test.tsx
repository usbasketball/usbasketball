// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "./dom";
import type { PdfData } from "@/lib/task-pdf";

const m = vi.hoisted(() => ({
  getData: vi.fn(),
  save: vi.fn(),
  text: vi.fn(),
  autoTable: vi.fn(),
}));
vi.mock("@/lib/actions/task-pdf", () => ({ getTaskPdfData: m.getData }));
vi.mock("next-intl", () => ({ useLocale: () => "nl" }));
vi.mock("jspdf", () => ({
  jsPDF: vi.fn(function () {
    return {
      setFontSize: vi.fn(),
      text: m.text,
      save: m.save,
      lastAutoTable: { finalY: 100 },
    };
  }),
}));
vi.mock("jspdf-autotable", () => ({ default: m.autoTable }));

import { DownloadPdfButton } from "./DownloadPdfButton";

const props = {
  title: "Task schedule 2026",
  hallTitle: "Hall duty",
  fileName: "plan.pdf",
  label: "Download PDF",
  busyLabel: "Generating…",
  errorLabel: "Could not create the PDF.",
};
const data: PdfData = {
  head: ["Home", "Other"],
  rows: [["A", ""]],
  extra: [],
};
const click = async (el: HTMLElement) => {
  await act(async () => el.querySelector("button")!.click());
};

describe("DownloadPdfButton", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("builds and saves the PDF, dropping an empty Other column", async () => {
    m.getData.mockResolvedValue(data);
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(m.getData).toHaveBeenCalledWith("nl");
    expect(m.save).toHaveBeenCalledWith("plan.pdf");
    expect(m.text).toHaveBeenCalledWith("Task schedule 2026", 14, 14);
    const opts = m.autoTable.mock.calls[0][1];
    expect(opts.head).toEqual([["Home"]]);
    expect(opts.body).toEqual([["A"]]);
    expect(m.autoTable).toHaveBeenCalledTimes(1);
    expect(el.querySelector("[role=alert]")).toBeNull();
  });

  it("keeps the Other column when used and adds the hall-duty list", async () => {
    m.getData.mockResolvedValue({
      head: ["Home", "Other"],
      rows: [["A", "Coach: Lee"]],
      extra: [["Sat", "09:00", "Orla"]],
    });
    const { el } = mount(<DownloadPdfButton {...props} />);
    await click(el);
    expect(m.autoTable.mock.calls[0][1].head).toEqual([["Home", "Other"]]);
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
