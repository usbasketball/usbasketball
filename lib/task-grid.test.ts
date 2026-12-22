import { describe, expect, it } from "vitest";
import {
  filterQuery,
  filterSchedule,
  isMine,
  mergeSpans,
  sortMatches,
  tasksByColumn,
} from "./task-grid";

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
    expect(r.referee1?.assignee.short_name).toBe("Pien");
    expect(r.referee2?.assignee.short_name).toBe("Agnes");
    expect(r.scorer?.assignee.short_name).toBe("Emma");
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

describe("sortMatches", () => {
  it("orders by date then time, keeps ties stable, and does not mutate", () => {
    const m = (date: string, start_time: string, home_team: string) => ({
      date,
      start_time,
      home_team,
    });
    const input = [
      m("2027-03-21", "17:00", "a"),
      m("2027-03-20", "14:00", "b"),
      m("2027-03-21", "13:00", "c"),
      m("2027-03-21", "17:00", "d"),
    ];
    expect(sortMatches(input).map((x) => x.home_team)).toEqual([
      "b",
      "c",
      "a",
      "d",
    ]);
    expect(input[0].home_team).toBe("a");
  });
});

describe("isMine", () => {
  it("matches only the same member_ref", () => {
    expect(isMine({ member_ref: "abc" }, "abc")).toBe(true);
    expect(isMine({ member_ref: "abc" }, "x")).toBe(false);
  });

  it("never matches when the member has no ref", () => {
    expect(isMine({ member_ref: null }, null)).toBe(false);
    expect(isMine({}, null)).toBe(false);
  });
});

describe("filterSchedule", () => {
  const who = (short_name: string, member_ref: string | null = null) => ({
    short_name,
    team: null,
    member_ref,
  });
  const match = (start_time: string, ...tasks: [string, string | null][]) => ({
    date: "2026-01-10",
    start_time,
    home_team: "A",
    away_team: "B",
    field: null,
    tasks: tasks.map(([n, r]) => ({
      task_type: "Scorer",
      assignee: who(n, r),
    })),
  });
  const schedule = {
    season: "s",
    half: 1,
    fetched_at: null,
    matches: [
      match("10:00:00", ["Sam", "me"]),
      match("12:00:00", ["Kim", null]),
    ],
    hall_slots: [
      { date: "2026-01-10", start_time: "12:00:00", assignee: who("Hal") },
      {
        date: "2026-02-01",
        start_time: "09:00:00",
        assignee: who("Hans", "me"),
      },
    ],
  };

  it("returns the schedule untouched without filters", () => {
    expect(filterSchedule(schedule, { q: " ", mine: false }, null)).toBe(
      schedule,
    );
  });

  it("matches names case-insensitively, via tasks or hall duty", () => {
    const byTask = filterSchedule(schedule, { q: "SAM", mine: false }, null);
    expect(byTask.matches).toHaveLength(1);
    expect(byTask.hall_slots).toHaveLength(0);
    const byHall = filterSchedule(schedule, { q: "hal", mine: false }, null);
    expect(byHall.matches.map((m) => m.start_time)).toEqual(["12:00:00"]);
    expect(byHall.hall_slots).toHaveLength(2 - 1);
  });

  it("keeps only own duties with mine, and nothing without a user ref", () => {
    const own = filterSchedule(schedule, { q: "", mine: true }, "me");
    expect(own.matches).toHaveLength(1);
    expect(own.hall_slots.map((s) => s.assignee.short_name)).toEqual(["Hans"]);
    const none = filterSchedule(schedule, { q: "", mine: true }, null);
    expect(none.matches).toHaveLength(0);
    expect(none.hall_slots).toHaveLength(0);
  });
});

describe("filterQuery", () => {
  it("builds the /tasks query string", () => {
    expect(filterQuery("", false)).toBe("");
    expect(filterQuery("  ", false)).toBe("");
    expect(filterQuery(" kim ", true)).toBe("q=kim&mine=1");
    expect(filterQuery("", true)).toBe("mine=1");
  });
});
