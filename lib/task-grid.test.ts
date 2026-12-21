import { describe, expect, it } from "vitest";
import { mergeSpans, tasksByColumn } from "./task-grid";

const a = (short_name: string) => ({ short_name, team: null });
const match = (tasks: [string, string][]) => ({
  date: "2026-09-13",
  start_time: "13:00",
  home_team: "H",
  away_team: "A",
  field: null,
  tasks: tasks.map(([task_type, n]) => ({ task_type, assignee: a(n) })),
});

describe("tasksByColumn", () => {
  it("puts two club referees in Referee 1 and 2 and keeps the rest in other", () => {
    const { cols: r, other } = tasksByColumn(
      match([
        ["Scheidsrechter club", "Pien"],
        ["Scheidsrechter club", "Agnes"],
        ["Scorer", "Emma"],
        ["Tafelofficial", "X"],
        ["Scheidsrechter club", "Third"],
      ]),
    );
    expect(r.referee1?.short_name).toBe("Pien");
    expect(r.referee2?.short_name).toBe("Agnes");
    expect(r.scorer?.short_name).toBe("Emma");
    expect(r.timer).toBeUndefined();
    expect(other.map((t) => t.assignee.short_name)).toEqual(["X", "Third"]);
  });
});

describe("mergeSpans", () => {
  it("merges days and same-time slots", () => {
    const rows = [
      { date: "d1", start_time: "11:00" },
      { date: "d1", start_time: "13:00" },
      { date: "d1", start_time: "13:00" },
      { date: "d2", start_time: "13:00" },
    ];
    expect(mergeSpans(rows)).toEqual({
      date: [3, 0, 0, 1],
      slot: [1, 2, 0, 1],
    });
  });
});
