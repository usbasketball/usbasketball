import { describe, expect, it } from "vitest";
import { buildPdfData, type PdfRow } from "./task-pdf";
import type { TaskSchedule } from "./task-schedule";

const labels = {
  day: (d: string) => d,
  head: new Proxy({}, { get: (_, k) => String(k) }) as never,
  title: "Club · Task schedule",
  subtitle: "Season s · first half",
  updated: "Last updated",
  downloaded: "Downloaded",
  hallTitle: "Hall duty",
  notes: ["n1", "n2"],
};
const texts = (r: PdfRow) => r.cells.map((c) => c.text);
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

const match = (
  date: string,
  start_time: string,
  home_team: string,
  tasks: TaskSchedule["matches"][number]["tasks"] = [],
): TaskSchedule["matches"][number] => ({
  date,
  start_time,
  home_team,
  away_team: "X",
  field: null,
  tasks,
});

describe("buildPdfData", () => {
  const { head, rows, extra, ...meta } = buildPdfData(schedule, labels);

  it("builds one neutral row per match", () => {
    // The Other column is left out when nobody has an other duty.
    expect(head).toHaveLength(rows[0].cells.length);
    expect(texts(rows[0])).toContain("Kim · H1 (×2)");
    expect(texts(rows[0])).toContain("Hal · H1");
    expect(texts(rows[0]).filter((c) => c === "NBB")).toHaveLength(2);
    expect(JSON.stringify(rows)).not.toContain("secret");
  });

  it("passes the heading and timestamps through", () => {
    expect(meta).toEqual({
      title: "Club · Task schedule",
      subtitle: "Season s · first half",
      updated: "Last updated",
      downloaded: "Downloaded",
      hallTitle: "Hall duty",
      notes: ["n1", "n2"],
    });
  });

  it("lists hall duty without a match separately", () => {
    expect(extra).toEqual([["2026-02-01", "09:00", "Orla · H1"]]);
  });

  it("merges the date, time and hall duty cells like the page", () => {
    const grid = buildPdfData(
      {
        ...schedule,
        matches: [
          match("2026-01-10", "10:00:00", "A"),
          match("2026-01-10", "10:00:00", "B"),
          match("2026-01-10", "12:00:00", "C"),
          match("2026-01-11", "12:00:00", "D"),
        ],
      },
      labels,
    ).rows;
    // 5 task columns + home, away, field; + time and hall at a new slot; + date at a new day
    expect(grid.map((r) => r.cells.length)).toEqual([11, 8, 10, 11]);
    expect(grid[0].cells[2]).toMatchObject({
      rowSpan: 3,
      bold: true,
      shade: true,
    });
    expect(grid[0].cells[3]).toMatchObject({ text: "10:00", rowSpan: 2 });
    expect(grid[0].cells[5]).toMatchObject({ text: "Hal · H1", rowSpan: 2 });
    expect(grid.map((r) => r.rule)).toEqual(["day", null, "slot", "day"]);
    expect(grid.map((r) => r.band)).toEqual([false, false, true, false]);
  });

  it("adds the Other column when a duty has no column", () => {
    const withOther = buildPdfData(
      {
        ...schedule,
        matches: [
          match("2026-01-10", "10:00:00", "A", [
            { task_type: "Coach", assignee: who("Lee") },
          ]),
        ],
      },
      labels,
    );
    expect(withOther.head.at(-1)).toBe("other");
    expect(texts(withOther.rows[0]).at(-1)).toBe("Coach: Lee · H1");
  });

  it("replaces characters outside Latin-1, which jsPDF cannot draw", () => {
    const { rows } = buildPdfData(
      {
        ...schedule,
        matches: [
          match("2026-01-10", "10:00:00", "A", [
            { task_type: "Timer", assignee: who("Štpán") },
          ]),
        ],
      },
      labels,
    );
    expect(texts(rows[0])).toContain("Stpán · H1");
  });
});
