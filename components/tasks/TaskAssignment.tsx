import type { Assignee } from "@/lib/task-schedule";

interface TaskAssignmentProps {
  assignee: Assignee;
  weight?: number;
}

function WeightBadge({ weight }: { weight: number }) {
  return (
    <span className="ml-1.5 border border-accent px-1.5 py-0.5 text-xs font-semibold leading-none text-accent">
      ×{weight}
    </span>
  );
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
        <WeightBadge weight={weight} />
      )}
    </span>
  );
}
