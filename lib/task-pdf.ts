import {
  mergeSpans,
  slotBands,
  sortMatches,
  TASK_COLUMNS,
  tasksByColumn,
} from "@/lib/task-grid";
import type { Assignee, TaskSchedule } from "@/lib/task-schedule";

export interface PdfLabels {
  head: Record<
    "home" | "away" | "date" | "time" | "field" | "hallDuty" | "other",
    string
  > &
    Record<(typeof TASK_COLUMNS)[number], string>;
  day: (date: string) => string;
  title: string;
  /** Scope of the schedule: season and half. */
  subtitle: string;
  updated: string | null;
  downloaded: string;
  hallTitle: string;
}

/** A table cell; `rowSpan` is set on the merged date, time and hall-duty cells. */
export interface PdfCell {
  text: string;
  rowSpan?: number;
  bold?: boolean;
  /** Darker fill, used for the date. */
  shade?: boolean;
}

export interface PdfRow {
  /** Cells covered by a merged cell above are left out. */
  cells: PdfCell[];
  /** Shaded time slot, like the table on the page. */
  band: boolean;
  /** Rule above the row: a new day or a new start time. */
  rule: "day" | "slot" | null;
}

export interface PdfData extends Pick<
  PdfLabels,
  "title" | "subtitle" | "updated" | "downloaded" | "hallTitle"
> {
  head: string[];
  rows: PdfRow[];
  /** Hall duty on a day or time without a home match: date, time, who. */
  extra: string[][];
}

// jsPDF's built-in fonts cannot draw characters outside Latin-1 (Š comes out letter-spaced).
const latin1 = (s: string) =>
  s.replace(/[^\u0000-\u00ff]/g, (c) =>
    c.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  );

const who = (a: Assignee, weight?: number) =>
  latin1(
    `${a.short_name}${a.team ? ` · ${a.team}` : ""}${weight === 2 ? " ×2" : ""}`,
  );

/** Plain data for the PDF: always the full schedule, nothing about the viewer. */
export function buildPdfData(
  schedule: TaskSchedule,
  { head, day, ...text }: PdfLabels,
): PdfData {
  const matches = sortMatches(schedule.matches);
  const spans = mergeSpans(matches);
  const band = slotBands(spans);
  const built = matches.map((m) => {
    const { cols, other } = tasksByColumn(m);
    const hall = schedule.hall_slots
      .filter((s) => s.date === m.date && s.start_time === m.start_time)
      .map((s) => who(s.assignee, s.weight));
    const otherText = other
      .map((o) => `${o.task_type}: ${who(o.assignee, o.weight)}`)
      .join("\n");
    return { m, cols, hall, otherText };
  });
  // Like the page, the Other column only appears when someone has an other duty.
  const showOther = built.some((r) => r.otherText);
  const rows = built.map(({ m, cols, hall, otherText }, i): PdfRow => {
    const cells: PdfCell[] = [
      { text: latin1(m.home_team) },
      { text: latin1(m.away_team) },
    ];
    if (spans.date[i] > 0)
      cells.push({
        text: day(m.date),
        rowSpan: spans.date[i],
        bold: true,
        shade: true,
      });
    if (spans.slot[i] > 0)
      cells.push({
        text: m.start_time.slice(0, 5),
        rowSpan: spans.slot[i],
        bold: true,
      });
    cells.push({ text: m.field ?? "" });
    if (spans.slot[i] > 0)
      cells.push({ text: hall.join("\n"), rowSpan: spans.slot[i] });
    for (const c of TASK_COLUMNS)
      cells.push({
        text: cols[c]
          ? who(cols[c].assignee, cols[c].weight)
          : m.federation_referees && c.startsWith("referee")
            ? "NBB"
            : "",
      });
    if (showOther) cells.push({ text: otherText });
    return {
      cells,
      band: band[i],
      rule: spans.date[i] > 0 ? "day" : spans.slot[i] > 0 ? "slot" : null,
    };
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
    ...text,
    head: [
      head.home,
      head.away,
      head.date,
      head.time,
      head.field,
      head.hallDuty,
      ...TASK_COLUMNS.map((c) => head[c]),
      ...(showOther ? [head.other] : []),
    ],
    rows,
    extra,
  };
}
