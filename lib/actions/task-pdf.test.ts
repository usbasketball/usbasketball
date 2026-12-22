import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getSession: vi.fn(),
  getTaskSchedule: vi.fn(),
  getTranslations: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({
  auth0: { getSession: m.getSession },
  authEnabled: () => true,
}));
vi.mock("@/lib/flags", () => ({
  tasksTable: async () => true,
  tasksPdfDownload: async () => true,
}));
vi.mock("@/lib/task-schedule", () => ({ getTaskSchedule: m.getTaskSchedule }));
vi.mock("next-intl/server", () => ({
  getTranslations: m.getTranslations,
  getFormatter: async () => ({ dateTime: () => "when" }),
}));

import { getTaskPdfData } from "./task-pdf";

describe("getTaskPdfData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getSession.mockResolvedValue({ user: {} });
    m.getTaskSchedule.mockResolvedValue({
      season: "2026-2027",
      half: 2,
      fetched_at: null,
      matches: [],
      hall_slots: [],
    });
    m.getTranslations.mockResolvedValue((k: string) => k);
  });

  it("rejects a locale the app does not serve, before doing any work", async () => {
    expect(await getTaskPdfData("xx")).toBeNull();
    expect(m.getSession).not.toHaveBeenCalled();
    expect(m.getTranslations).not.toHaveBeenCalled();
  });

  it("passes the locale to next-intl, which cannot read root params in an action", async () => {
    const data = await getTaskPdfData("en");
    expect(m.getTranslations).toHaveBeenCalledWith({
      locale: "en",
      namespace: "Tasks",
    });
    expect(data?.title).toContain("US Basketball");
    expect(data?.updated).toBeNull();
    expect(data?.notes).toHaveLength(3);
    expect(data?.notes[2]).toMatch(/^\(×2\)/);
  });

  it("returns null without a session", async () => {
    m.getSession.mockResolvedValue(null);
    expect(await getTaskPdfData("nl")).toBeNull();
  });
});
