import { getFormatter, getTranslations } from "next-intl/server";
import {
  mergeSpans,
  slotBands,
  TASK_COLUMNS,
  tasksByColumn,
} from "@/lib/task-grid";
import type { TaskSchedule } from "@/lib/task-schedule";

type Assignee = TaskSchedule["hall_slots"][number]["assignee"];

function Who({ a }: { a: Assignee }) {
  return (
    <>
      {a.short_name}
      {a.team && <span className="text-ink-muted"> · {a.team}</span>}
    </>
  );
}

export async function TaskTable({ schedule }: { schedule: TaskSchedule }) {
  const t = await getTranslations("Tasks");
  const format = await getFormatter();
  const day = (d: string) =>
    format.dateTime(new Date(`${d}T12:00:00Z`), {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Europe/Amsterdam",
    });

  if (!schedule.matches.length && !schedule.hall_slots.length) {
    return (
      <p className="mt-12 border border-line bg-paper p-8 text-center text-ink-muted">
        {t("tableEmpty")}
      </p>
    );
  }

  const { matches } = schedule;
  const spans = mergeSpans(matches);
  const hall = new Map(
    schedule.hall_slots.map((s) => [`${s.date}|${s.start_time}`, s.assignee]),
  );
  const band = slotBands(spans);
  const empty = (
    <span className="text-ink-muted" aria-label={t("noTask")}>
      —
    </span>
  );
  const head = [
    "home",
    "away",
    "date",
    "time",
    "field",
    "hallDuty",
    ...TASK_COLUMNS,
  ] as const;

  return (
    <div className="mt-8">
      <div className="max-h-[80vh] overflow-auto border border-line">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{t("caption")}</caption>
          <thead className="sticky top-0 z-10 bg-paper">
            <tr>
              {head.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                >
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matches.map((m, i) => {
              const cols = tasksByColumn(m);
              const newDay = spans.date[i] > 0;
              const hallDuty = hall.get(`${m.date}|${m.start_time}`);
              const tint = band[i] ? "bg-paper/60" : "bg-white";
              const border = newDay
                ? "border-t-2 border-ink-muted"
                : spans.slot[i] > 0
                  ? "border-t border-ink"
                  : "border-t border-line";
              return (
                <tr
                  key={`${m.date}-${m.start_time}-${m.home_team}-${m.away_team}`}
                  className={`${border} ${tint}`}
                >
                  <td className="whitespace-nowrap px-3 py-2">{m.home_team}</td>
                  <td className="whitespace-nowrap px-3 py-2">{m.away_team}</td>
                  {spans.date[i] > 0 && (
                    <td
                      rowSpan={spans.date[i]}
                      className="whitespace-nowrap bg-paper px-3 py-2 align-top font-semibold"
                    >
                      {day(m.date)}
                    </td>
                  )}
                  {spans.slot[i] > 0 && (
                    <td
                      rowSpan={spans.slot[i]}
                      className="px-3 py-2 align-top font-bold tabular-nums"
                    >
                      {m.start_time}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-3 py-2">
                    {m.field ?? ""}
                  </td>
                  {spans.slot[i] > 0 && (
                    <td
                      rowSpan={spans.slot[i]}
                      className="whitespace-nowrap px-3 py-2 align-top"
                    >
                      {hallDuty ? <Who a={hallDuty} /> : empty}
                    </td>
                  )}
                  {TASK_COLUMNS.map((c) => (
                    <td key={c} className="whitespace-nowrap px-3 py-2">
                      {cols[c] ? <Who a={cols[c]} /> : empty}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {schedule.fetched_at && (
        <p className="mt-4 text-xs text-ink-muted">
          {t("refreshed", {
            when: format.dateTime(new Date(schedule.fetched_at), {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Europe/Amsterdam",
            }),
          })}
        </p>
      )}
    </div>
  );
}
