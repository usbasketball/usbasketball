import type { Assignee } from "@/lib/task-schedule";

interface TaskAssignmentProps {
  assignee: Assignee;
  weight?: number;
  /** Tooltip explaining a double duty (translated by the caller). */
  doubleDutyHint?: string;
  /** Search text; the matching part of the name is emphasised. */
  match?: string;
}

function DoubleDutyBadge({ hint }: { hint?: string }) {
  return (
    <span
      title={hint}
      tabIndex={0}
      className="ml-1.5 cursor-help border border-accent px-1.5 py-0.5 text-xs font-semibold leading-none text-accent"
    >
      ×2
      {hint && <span className="sr-only"> ({hint})</span>}
    </span>
  );
}

/** Who does a duty, with `×2` when it counts double. The caller highlights the cell. */
export function TaskAssignment({
  assignee,
  weight,
  doubleDutyHint,
  match,
}: TaskAssignmentProps) {
  const name = assignee.short_name;
  const needle = match?.trim().toLowerCase();
  const at = needle ? name.toLowerCase().indexOf(needle) : -1;
  return (
    <span>
      {at < 0 ? (
        name
      ) : (
        <>
          {name.slice(0, at)}
          <mark className="bg-transparent font-bold underline">
            {name.slice(at, at + needle!.length)}
          </mark>
          {name.slice(at + needle!.length)}
        </>
      )}
      {assignee.team && (
        <span className="text-ink-muted"> · {assignee.team}</span>
      )}
      {weight === 2 && <DoubleDutyBadge hint={doubleDutyHint} />}
    </span>
  );
}
