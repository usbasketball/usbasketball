"use server";

import { hasLocale } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { auth0, authEnabled } from "@/lib/auth";
import { tasksPdfDownload, tasksTable } from "@/lib/flags";
import { TASK_COLUMNS } from "@/lib/task-grid";
import { buildPdfData, type PdfData, type PdfLabels } from "@/lib/task-pdf";
import { getSiteName } from "@/lib/site";
import { getTaskSchedule } from "@/lib/task-schedule";

/** The full, neutral schedule for the PDF; built on click so it stays out of the page payload. Null when unavailable. */
export async function getTaskPdfData(locale: string): Promise<PdfData | null> {
  // The locale comes from the client. Passing it explicitly also keeps next-intl
  // off `next/root-params`, which throws inside Server Actions.
  if (!hasLocale(routing.locales, locale)) return null;
  const session = authEnabled() ? await auth0.getSession() : null;
  // Flag off: /tasks serves the CMS PDF, so there is nothing to generate.
  if (!session || !(await tasksTable()) || !(await tasksPdfDownload()))
    return null;
  const schedule = await getTaskSchedule();
  if (!schedule) return null;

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
  const stamp = (d: Date) =>
    format.dateTime(d, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Amsterdam",
    });
  return buildPdfData(schedule, {
    title: `${getSiteName(locale)} · ${t("title")}`,
    subtitle: t("pdfScope", {
      season: schedule.season,
      half: String(schedule.half),
    }),
    updated: schedule.fetched_at
      ? t("refreshed", { when: stamp(new Date(schedule.fetched_at)) })
      : null,
    downloaded: t("pdfDownloaded", { when: stamp(new Date()) }),
    hallTitle: t("hallDuty"),
    notes: [t("pdfLatest"), t("pdfPresent"), `(×2): ${t("doubleDutyHint")}`],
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
