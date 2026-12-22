import { describe, expect, it } from "vitest";
import { buildPdfData } from "./task-pdf";
import type { TaskSchedule } from "./task-schedule";

const labels = {
  day: (d: string) => d,
  head: new Proxy({}, { get: (_, k) => String(k) }) as never,
};
const who = (short_name: string) => ({
  short_name,
  team: "H1",
  member_ref: "secret",
});
const schedule: TaskSchedule = {
  season: "s",
  half: 1,
  fetched_at: null,
  matches: [
    {
      date: "2026-01-10",
      start_time: "10:00:00",
      home_team: "A",
      away_team: "B",
      field: "1",
      federation_referees: true,
      tasks: [{ task_type: "Timer", weight: 2, assignee: who("Kim") }],
    },
  ],
  hall_slots: [
    { date: "2026-01-10", start_time: "10:00:00", assignee: who("Hal") },
    { date: "2026-02-01", start_time: "09:00:00", assignee: who("Orla") },
  ],
};

describe("buildPdfData", () => {
  const { head, rows, extra } = buildPdfData(schedule, labels);

  it("builds one neutral row per match", () => {
    expect(head).toHaveLength(rows[0].length);
    expect(rows[0]).toContain("Kim · H1 ×2");
    expect(rows[0]).toContain("Hal · H1");
    expect(rows[0].filter((c) => c === "NBB")).toHaveLength(2);
    expect(JSON.stringify(rows)).not.toContain("secret");
  });

  it("lists hall duty without a match separately", () => {
    expect(extra).toEqual([["2026-02-01", "09:00", "Orla · H1"]]);
  });
});
