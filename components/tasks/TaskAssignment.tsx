import type { Assignee } from "@/lib/task-schedule";

interface TaskAssignmentProps {
  assignee: Assignee;
  weight?: number;
  /** Tooltip explaining a double duty (translated by the caller). */
  doubleDutyHint?: string;
}

function DoubleDutyBadge({ hint }: { hint?: string }) {
  return (
    <span
      title={hint}
      className="ml-1.5 cursor-pointer border border-accent px-1.5 py-0.5 text-xs font-semibold leading-none text-accent"
    >
      ×2
    </span>
  );
}

/** Who does a duty, with `×2` when it counts double. The caller highlights the cell. */
export function TaskAssignment({
  assignee,
  weight,
  doubleDutyHint,
}: TaskAssignmentProps) {
  return (
    <span>
      {assignee.short_name}
      {assignee.team && (
        <span className="text-ink-muted"> · {assignee.team}</span>
      )}
      {weight === 2 && <DoubleDutyBadge hint={doubleDutyHint} />}
    </span>
  );
}
