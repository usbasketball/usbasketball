import { getFormatter, getTranslations } from "next-intl/server";
import type { TaskSchedule } from "@/lib/task-schedule";

type Assignee = TaskSchedule["hall_slots"][number]["assignee"];

function who(a: Assignee) {
  return a.team ? `${a.short_name} (${a.team})` : a.short_name;
}

export async function TaskTable({ schedule }: { schedule: TaskSchedule }) {
  const t = await getTranslations("Tasks");
  const format = await getFormatter();
  const day = (d: string) =>
    format.dateTime(new Date(`${d}T12:00:00Z`), {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Europe/Amsterdam",
    });

  if (!schedule.matches.length && !schedule.hall_slots.length) {
    return (
      <p className="mt-12 border border-line bg-paper p-8 text-center text-ink-muted">
        {t("tableEmpty")}
      </p>
    );
  }

  return (
    <div className="mt-8 space-y-10">
      {schedule.matches.length > 0 && (
        <ul className="space-y-4">
          {schedule.matches.map((m) => (
            <li
              key={`${m.date}-${m.start_time}-${m.home_team}-${m.away_team}`}
              className="border border-line p-4"
            >
              <p className="text-sm text-ink-muted">
                {day(m.date)} · {m.start_time}
                {m.field ? ` · ${m.field}` : ""}
              </p>
              <p className="font-semibold text-ink">
                {m.home_team} – {m.away_team}
              </p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 text-sm">
                {m.tasks.map((task, i) => (
                  <div key={i} className="contents">
                    <dt className="text-ink-muted">{task.task_type}</dt>
                    <dd className="text-ink">{who(task.assignee)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}

      {schedule.hall_slots.length > 0 && (
        <section>
          <h2 className="font-display text-2xl uppercase tracking-wide text-ink">
            {t("hallDuty")}
          </h2>
          <ul className="mt-4 divide-y divide-line border border-line">
            {schedule.hall_slots.map((s) => (
              <li
                key={`${s.date}-${s.start_time}-${s.assignee.short_name}`}
                className="flex justify-between gap-4 p-3 text-sm"
              >
                <span className="text-ink-muted">
                  {day(s.date)} · {s.start_time}
                </span>
                <span className="text-ink">{who(s.assignee)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {schedule.fetched_at && (
        <p className="text-xs text-ink-muted">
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
