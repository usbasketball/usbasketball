import { getTranslations } from "next-intl/server";
import { isMine } from "@/lib/task-grid";
import type { TaskSchedule } from "@/lib/task-schedule";

type Assignee = TaskSchedule["hall_slots"][number]["assignee"];

interface TaskAssignmentProps {
  assignee: Assignee;
  weight?: number;
  user_ref: string | null;
}

/** Who does a duty; a duty's assignee and weight; for the logged-in member's own duty (the cell background is set by the caller, this adds the screen-reader label). */
export async function TaskAssignment({
  assignee,
  weight,
  user_ref,
}: TaskAssignmentProps) {
  const t = await getTranslations("Tasks");
  const me = isMine(assignee, user_ref);
  return (
    <span>
      {assignee.short_name}
      {assignee.team && (
        <span className="text-ink-muted"> · {assignee.team}</span>
      )}
      {weight !== undefined && weight > 1 && (
        <span className="ml-1 font-semibold">×{weight}</span>
      )}
      {me && <span className="sr-only"> ({t("mine")})</span>}
    </span>
  );
}
