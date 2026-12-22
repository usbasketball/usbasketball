import type { TaskSchedule } from "@/lib/task-schedule";

type Match = TaskSchedule["matches"][number];

export const TASK_COLUMNS = [
  "referee1",
  "referee2",
  "scorer",
  "timer",
  "shotclock",
] as const;
export type TaskColumn = (typeof TASK_COLUMNS)[number];

// The endpoint sends the FOYS role label; the grid has one column per role.
const COLUMN_OF: Record<string, TaskColumn | undefined> = {
  "Scheidsrechter club": "referee1",
  Scorer: "scorer",
  Timer: "timer",
  "Schotklok operator": "shotclock",
};

/**
 * The club's two referees fill Referee 1 then Referee 2, in the order sent.
 * Anything without a free column (other roles, a third referee) goes to `other`
 * so no volunteer disappears from the table.
 */
export function tasksByColumn(m: Match) {
  const cols: Partial<Record<TaskColumn, Match["tasks"][number]>> = {};
  const other: Match["tasks"] = [];
  for (const t of m.tasks) {
    let col = COLUMN_OF[t.task_type];
    if (col === "referee1" && cols.referee1) col = "referee2";
    if (col && !cols[col]) cols[col] = t;
    else other.push(t);
  }
  return { cols, other };
}

/** Matches by date, then start time (the server's order is not reliable); stable, so ties keep their order. */
export function sortMatches<M extends Pick<Match, "date" | "start_time">>(
  matches: M[],
): M[] {
  return [...matches].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time),
  );
}

/** Row spans (matches must be sorted, see `sortMatches`): `date` over a day, `slot` over matches starting at the same time. 0 = covered. */
export function mergeSpans(matches: Pick<Match, "date" | "start_time">[]) {
  const date = new Array<number>(matches.length).fill(0);
  const slot = new Array<number>(matches.length).fill(0);
  let dateStart = 0;
  let slotStart = 0;
  matches.forEach((m, i) => {
    const prev = matches[i - 1];
    if (!prev || prev.date !== m.date) dateStart = i;
    if (!prev || prev.date !== m.date || prev.start_time !== m.start_time)
      slotStart = i;
    date[dateStart]++;
    slot[slotStart]++;
  });
  return { date, slot };
}

/** True for odd time slots within a day, so each slot reads as one block. */
export function slotBands(spans: ReturnType<typeof mergeSpans>): boolean[] {
  return spans.date.reduce<{ n: number; out: boolean[] }>(
    (acc, _, i) => {
      if (spans.date[i] > 0) acc.n = 0;
      else if (spans.slot[i] > 0) acc.n += 1;
      acc.out.push(acc.n % 2 === 1);
      return acc;
    },
    { n: 0, out: [] },
  ).out;
}

/** True when the assignee is the logged-in member (`userRef` = their member_ref). */
export function isMine(
  assignee: { member_ref?: string | null },
  userRef: string | null,
): boolean {
  return userRef !== null && assignee.member_ref === userRef;
}

/** Keeps the duties whose assignee matches `q` (name, case-insensitive) and, with `mine`, is the member. A match stays when one of its tasks or its hall slot does. */
export function filterSchedule(
  schedule: TaskSchedule,
  { q, mine }: { q: string; mine: boolean },
  userRef: string | null,
): TaskSchedule {
  const needle = q.trim().toLowerCase();
  const ok = (a: { short_name: string; member_ref?: string | null }) =>
    a.short_name.toLowerCase().includes(needle) &&
    (!mine || isMine(a, userRef));
  if (!needle && !mine) return schedule;
  const hall_slots = schedule.hall_slots.filter((s) => ok(s.assignee));
  const slots = new Set(hall_slots.map((s) => `${s.date}|${s.start_time}`));
  return {
    ...schedule,
    hall_slots,
    matches: schedule.matches.filter(
      (m) =>
        m.tasks.some((t) => ok(t.assignee)) ||
        slots.has(`${m.date}|${m.start_time}`),
    ),
  };
}

/** Query string for the /tasks filters (no leading "?"); empty when no filter is set. */
export function filterQuery(q: string, mine: boolean): string {
  const p = new URLSearchParams();
  if (q.trim()) p.set("q", q.trim());
  if (mine) p.set("mine", "1");
  return p.toString();
}
