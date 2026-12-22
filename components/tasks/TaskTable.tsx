import { getFormatter, getTranslations } from "next-intl/server";
import {
  mergeSpans,
  slotBands,
  sortMatches,
  TASK_COLUMNS,
  tasksByColumn,
  isMine,
  filterSchedule,
} from "@/lib/task-grid";
import { Link } from "@/i18n/navigation";
import { DownloadPdfButton } from "@/components/tasks/DownloadPdfButton";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskAssignment } from "@/components/tasks/TaskAssignment";
import { tasksPdfDownload } from "@/lib/flags";
import type { TaskSchedule, HallSlot } from "@/lib/task-schedule";

// Cell background for the member's own duty.
const MINE = "bg-amber-100";

interface TaskTableProps {
  schedule: TaskSchedule;
  userRef: string | null;
  query?: string;
  onlyMine?: boolean;
}

export async function TaskTable({
  schedule: full,
  userRef,
  query = "",
  onlyMine = false,
}: TaskTableProps) {
  const t = await getTranslations("Tasks");
  const format = await getFormatter();
  const showPdf = await tasksPdfDownload();
  const doubleDutyHint = t("doubleDutyHint");
  const day = (d: string) =>
    format.dateTime(new Date(`${d}T12:00:00Z`), {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Europe/Amsterdam",
    });

  if (!full.matches.length && !full.hall_slots.length) {
    return (
      <p className="mt-12 border border-line bg-paper p-8 text-center text-ink-muted">
        {t("tableEmpty")}
      </p>
    );
  }

  const schedule = filterSchedule(
    full,
    { q: query, mine: onlyMine && userRef !== null },
    userRef,
  );
  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <TaskFilters
        query={query}
        onlyMine={onlyMine && userRef !== null}
        canFilterMine={userRef !== null}
      />
      {showPdf && (
        <DownloadPdfButton
          title={`${t("title")} ${full.season}`}
          hallTitle={t("hallDuty")}
          fileName={`takenschema-${full.season.replace(/\W+/g, "-")}-h${full.half}.pdf`}
          label={t("downloadPdf")}
          busyLabel={t("pdfBusy")}
          errorLabel={t("pdfError")}
        />
      )}
    </div>
  );

  if (!schedule.matches.length && !schedule.hall_slots.length) {
    return (
      <div className="mt-8">
        {toolbar}
        <p className="mt-8 border border-line bg-paper p-8 text-center text-ink-muted">
          {t("noMatches")}{" "}
          <Link href="/tasks" className="underline hover:text-ink">
            {t("clearFilters")}
          </Link>
        </p>
      </div>
    );
  }

  const matches = sortMatches(schedule.matches);
  const spans = mergeSpans(matches);
  const hall = new Map<string, HallSlot[]>();
  for (const s of schedule.hall_slots) {
    const k = `${s.date}|${s.start_time}`;
    hall.set(k, [...(hall.get(k) ?? []), s]);
  }
  const rows = matches.map((m) => ({ m, ...tasksByColumn(m) }));
  const showOther = rows.some((r) => r.other.length > 0);
  const matchSlots = new Set(matches.map((m) => `${m.date}|${m.start_time}`));
  // Hall duty on a day or time without a home match has no row of its own.
  const orphans = schedule.hall_slots.filter(
    (s) => !matchSlots.has(`${s.date}|${s.start_time}`),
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
    ...(showOther ? (["other"] as const) : []),
  ] as const;

  return (
    <div className="mt-8">
      {toolbar}
      <div className="mt-4 max-h-[80vh] overflow-auto border border-line">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              {head.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="sticky top-0 z-10 whitespace-nowrap bg-paper px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                >
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, cols, other }, i) => {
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
                      {m.start_time.slice(0, 5)}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-3 py-2">
                    {m.field ?? ""}
                  </td>
                  {spans.slot[i] > 0 && (
                    <td
                      rowSpan={spans.slot[i]}
                      className={`whitespace-nowrap px-3 py-2 align-top ${hallDuty?.some((s) => isMine(s.assignee, userRef)) ? MINE : ""}`}
                    >
                      {hallDuty
                        ? hallDuty.map((s, j) => (
                            <div key={j}>
                              <TaskAssignment
                                assignee={s.assignee}
                                weight={s.weight}
                                doubleDutyHint={doubleDutyHint}
                                match={query}
                              />
                            </div>
                          ))
                        : empty}
                    </td>
                  )}
                  {TASK_COLUMNS.map((c) => (
                    <td
                      key={c}
                      className={`whitespace-nowrap px-3 py-2 ${cols[c] && isMine(cols[c].assignee, userRef) ? MINE : ""}`}
                    >
                      {cols[c] ? (
                        <TaskAssignment
                          assignee={cols[c].assignee}
                          weight={cols[c].weight}
                          doubleDutyHint={doubleDutyHint}
                          match={query}
                        />
                      ) : m.federation_referees && c.startsWith("referee") ? (
                        <span className="text-ink-muted">NBB</span>
                      ) : (
                        empty
                      )}
                    </td>
                  ))}
                  {showOther && (
                    <td
                      className={`whitespace-nowrap px-3 py-2 ${other.some((o) => isMine(o.assignee, userRef)) ? MINE : ""}`}
                    >
                      {other.length
                        ? other.map((o, j) => (
                            <div key={j}>
                              <span className="text-ink-muted">
                                {o.task_type}:{" "}
                              </span>
                              <TaskAssignment
                                assignee={o.assignee}
                                weight={o.weight}
                                doubleDutyHint={doubleDutyHint}
                                match={query}
                              />
                            </div>
                          ))
                        : empty}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {orphans.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-2xl uppercase tracking-wide text-ink">
            {t("hallDuty")}
          </h2>
          <ul className="mt-4 divide-y divide-line border border-line">
            {orphans.map((s) => (
              <li
                key={`${s.date}-${s.start_time}-${s.assignee.short_name}`}
                className={`flex justify-between gap-4 p-3 text-sm ${isMine(s.assignee, userRef) ? MINE : ""}`}
              >
                <span className="text-ink-muted">
                  {day(s.date)} · {s.start_time.slice(0, 5)}
                </span>
                <TaskAssignment
                  assignee={s.assignee}
                  weight={s.weight}
                  doubleDutyHint={doubleDutyHint}
                  match={query}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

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
