import type { TaskSchedule } from "@/lib/task-schedule";

type Assignee = TaskSchedule["hall_slots"][number]["assignee"];

interface TaskAssignmentProps {
  assignee: Assignee;
  weight?: number;
}

/** Who does a duty, with `×N` when it counts more than one. The caller highlights the cell. */
export function TaskAssignment({ assignee, weight }: TaskAssignmentProps) {
  return (
    <span>
      {assignee.short_name}
      {assignee.team && (
        <span className="text-ink-muted"> · {assignee.team}</span>
      )}
      {weight !== undefined && weight > 1 && (
        <span className="ml-1.5 rounded-full border border-accent px-1.5 py-0.5 text-xs font-semibold leading-none text-accent">
          ×{weight}
        </span>
      )}
    </span>
  );
}
