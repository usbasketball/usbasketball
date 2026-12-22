import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { auth0, authEnabled } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { TaskTable } from "@/components/tasks/TaskTable";
import { tasksTable } from "@/lib/flags";
import { getTaskSchedule, memberRef } from "@/lib/task-schedule";
import { getTasksPdf } from "@/lib/tasks-pdf";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[]; mine?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata.tasks" });

  return pageMetadata({
    locale,
    pathname: "/tasks",
    title: t("title"),
    description: t("description"),
    robots: { index: false, follow: false },
  });
}

export default async function TasksPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const t = await getTranslations({ locale, namespace: "Tasks" });

  const session = authEnabled() ? await auth0.getSession() : null;
  if (!session) {
    return redirect({ href: "/login", locale });
  }

  const schedule = (await tasksTable()) ? await getTaskSchedule() : null;
  const email = session.user.email_verified ? session.user.email : null;
  const mine = email ? memberRef(email) : null;
  const pdf = schedule ? null : await getTasksPdf();

  return (
    <div
      className={`mx-auto px-4 py-16 sm:px-6 ${schedule ? "max-w-[96rem]" : "max-w-3xl"}`}
    >
      <h1 className="font-display text-4xl uppercase tracking-wide text-ink sm:text-5xl">
        {t("title")}
      </h1>

      <p className="mt-4 max-w-3xl text-ink-muted">
        {t.rich("intro", {
          link: (chunks) => (
            <Link href="/learning" className="underline hover:text-ink">
              {chunks}
            </Link>
          ),
        })}
      </p>

      {schedule ? (
        <TaskTable
          schedule={schedule}
          userRef={mine}
          query={q}
          onlyMine={sp.mine === "1"}
        />
      ) : !pdf ? (
        <p className="mt-12 border border-line bg-paper p-8 text-center text-ink-muted">
          {t("empty")}
        </p>
      ) : (
        <>
          <div className="mt-8 flex justify-end">
            <a
              href={pdf.url}
              download={pdf.fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-line px-4 py-2 text-sm font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-paper"
            >
              {t("download")}
            </a>
          </div>

          <iframe
            src={pdf.url}
            title={t("pdfTitle")}
            className="mt-4 h-[75vh] w-full border border-line bg-white"
          />
        </>
      )}
    </div>
  );
}
