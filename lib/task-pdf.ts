import { sortMatches, TASK_COLUMNS, tasksByColumn } from "@/lib/task-grid";
import type { Assignee, TaskSchedule } from "@/lib/task-schedule";

export interface PdfLabels {
  head: Record<
    "home" | "away" | "date" | "time" | "field" | "hallDuty" | "other",
    string
  > &
    Record<(typeof TASK_COLUMNS)[number], string>;
  day: (date: string) => string;
}

export interface PdfData {
  head: string[];
  rows: string[][];
  /** Hall duty on a day or time without a home match: date, time, who. */
  extra: string[][];
}

const who = (a: Assignee, weight?: number) =>
  `${a.short_name}${a.team ? ` · ${a.team}` : ""}${weight === 2 ? " ×2" : ""}`;

/** Plain strings for the PDF: always the full schedule, nothing about the viewer. */
export function buildPdfData(
  schedule: TaskSchedule,
  { head, day }: PdfLabels,
): PdfData {
  const matches = sortMatches(schedule.matches);
  const rows = matches.map((m) => {
    const { cols, other } = tasksByColumn(m);
    const hall = schedule.hall_slots
      .filter((s) => s.date === m.date && s.start_time === m.start_time)
      .map((s) => who(s.assignee, s.weight));
    return [
      m.home_team,
      m.away_team,
      day(m.date),
      m.start_time.slice(0, 5),
      m.field ?? "",
      hall.join("\n"),
      ...TASK_COLUMNS.map((c) =>
        cols[c]
          ? who(cols[c].assignee, cols[c].weight)
          : m.federation_referees && c.startsWith("referee")
            ? "NBB"
            : "",
      ),
      other
        .map((o) => `${o.task_type}: ${who(o.assignee, o.weight)}`)
        .join("\n"),
    ];
  });
  const slots = new Set(matches.map((m) => `${m.date}|${m.start_time}`));
  const extra = schedule.hall_slots
    .filter((s) => !slots.has(`${s.date}|${s.start_time}`))
    .map((s) => [
      day(s.date),
      s.start_time.slice(0, 5),
      who(s.assignee, s.weight),
    ]);
  return {
    head: [
      head.home,
      head.away,
      head.date,
      head.time,
      head.field,
      head.hallDuty,
      ...TASK_COLUMNS.map((c) => head[c]),
      head.other,
    ],
    rows,
    extra,
  };
}
