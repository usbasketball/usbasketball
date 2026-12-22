"use server";

import * as Sentry from "@sentry/nextjs";
import { hasLocale } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { auth0, authEnabled } from "@/lib/auth";
import { tasksPdfDownload, tasksTable } from "@/lib/flags";
import { TASK_COLUMNS } from "@/lib/task-grid";
import { buildPdfData, type PdfData, type PdfLabels } from "@/lib/task-pdf";
import { getTaskSchedule } from "@/lib/task-schedule";

/** The full, neutral schedule for the PDF; built on click so it stays out of the page payload. Null when unavailable. */
export async function getTaskPdfData(locale: string): Promise<PdfData | null> {
  // The locale comes from the client. Passing it explicitly also keeps next-intl
  // off `next/root-params`, which throws inside Server Actions.
  if (!hasLocale(routing.locales, locale)) return null;
  const session = authEnabled() ? await auth0.getSession() : null;
  // Flag off: /tasks serves the CMS PDF, so there is nothing to generate.
  const f = [!!session, await tasksTable(), await tasksPdfDownload()];
  if (f.includes(false)) {
    Sentry.captureMessage("task-pdf: unavailable", {
      level: "warning",
      extra: { session: f[0], tasksTable: f[1], tasksPdfDownload: f[2] },
    });
    return null;
  }
  const schedule = await getTaskSchedule();
  if (!schedule) {
    Sentry.captureMessage("task-pdf: no schedule", { level: "warning" });
    return null;
  }

  const t = await getTranslations({ locale, namespace: "Tasks" });
  const format = await getFormatter({ locale });
  const keys = [
    "home",
    "away",
    "date",
    "time",
    "field",
    "hallDuty",
    "other",
    ...TASK_COLUMNS,
  ] as const;
  return buildPdfData(schedule, {
    day: (d) =>
      format.dateTime(new Date(`${d}T12:00:00Z`), {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Amsterdam",
      }),
    head: Object.fromEntries(keys.map((k) => [k, t(k)])) as PdfLabels["head"],
  });
}
