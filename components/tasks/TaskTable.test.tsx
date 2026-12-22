import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (k: string) => k,
  getFormatter: async () => ({
    dateTime: (d: Date) => d.toISOString().slice(0, 10),
  }),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("./TaskFilters", () => ({ TaskFilters: () => null }));
vi.mock("./DownloadPdfButton", () => ({ DownloadPdfButton: () => null }));
vi.mock("@/lib/flags", () => ({ tasksPdfDownload: async () => true }));

import { TaskTable } from "./TaskTable";
import type { TaskSchedule } from "@/lib/task-schedule";

const person = (name: string, ref: string | null = null) => ({
  short_name: name,
  team: null,
  member_ref: ref,
});

const base: TaskSchedule = {
  season: "2026",
  half: 1,
  fetched_at: null,
  matches: [
    {
      date: "2026-01-10",
      start_time: "10:00:00",
      home_team: "Heren 1",
      away_team: "Rivals",
      field: "A",
      tasks: [
        { task_type: "Scorer", assignee: person("Sam", "me") },
        { task_type: "Timer", weight: 2, assignee: person("Kim") },
        { task_type: "Coach", assignee: person("Lee") },
      ],
    },
  ],
  hall_slots: [
    { date: "2026-01-10", start_time: "10:00:00", assignee: person("Hal") },
    { date: "2026-02-01", start_time: "09:00:00", assignee: person("Orla") },
  ],
};

const render = async (
  schedule: TaskSchedule,
  mine: string | null = null,
  extra: { query?: string; onlyMine?: boolean } = {},
) =>
  renderToStaticMarkup(await TaskTable({ schedule, userRef: mine, ...extra }));

describe("TaskTable", () => {
  it("shows the empty message without matches or hall duty", async () => {
    const html = await render({ ...base, matches: [], hall_slots: [] });
    expect(html).toContain("tableEmpty");
    expect(html).not.toContain("<table");
  });

  it("renders match rows with duties, hall duty and the Other column", async () => {
    const html = await render(base);
    for (const s of ["Heren 1", "Rivals", "10:00", "Sam", "Kim", "Hal"]) {
      expect(html).toContain(s);
    }
    expect(html).toContain("Coach: ");
    expect(html).toContain("Lee");
  });

  it("lists hall duty without a home match separately", async () => {
    const html = await render(base);
    expect(html).toContain("Orla");
    expect(html).toContain("09:00");
  });

  it("marks only the member's own duty and the double duty", async () => {
    const html = await render(base, "me");
    expect(html.match(/bg-amber-100/g)).toHaveLength(1);
    expect(html).toContain("×2");
    expect(html).toContain('title="doubleDutyHint"');
  });

  it("shows NBB for referee columns when the federation appoints them", async () => {
    const m = { ...base.matches[0], federation_referees: true, tasks: [] };
    const html = await render({ ...base, matches: [m], hall_slots: [] });
    expect(html.match(/NBB/g)).toHaveLength(2);
    expect(html).not.toContain("Other");
  });

  it("filters by assignee name and shows noMatches when nothing fits", async () => {
    const html = await render(base, null, { query: "kim" });
    expect(html).toContain("Kim");
    expect(html).not.toContain("Orla");
    expect(await render(base, null, { query: "zzz" })).toContain("noMatches");
  });

  it("shows only the member's own duties when onlyMine is on", async () => {
    expect(await render(base, "me", { onlyMine: true })).toContain("Sam");
    expect(await render(base, "nobody", { onlyMine: true })).toContain(
      "noMatches",
    );
  });

  it("lets the team and date cells wrap so the table fits without clipping the last columns", async () => {
    const html = await render(base);
    const cell = (text: string) =>
      html.match(new RegExp(`<td[^>]*class="([^"]*)"[^>]*>${text}</td>`))?.[1];
    expect(cell("Heren 1")).not.toContain("whitespace-nowrap");
    expect(cell("Rivals")).not.toContain("whitespace-nowrap");
    expect(cell("2026-01-10")).not.toContain("whitespace-nowrap");
  });

  it("keeps the scroller positioned so sr-only text can't extend the page below the footer", async () => {
    const html = await render(base);
    expect(html).toMatch(/<div class="relative [^"]*overflow-auto/);
  });
});
