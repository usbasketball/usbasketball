"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { filterQuery } from "@/lib/task-grid";

interface Props {
  query: string;
  onlyMine: boolean;
  canFilterMine: boolean;
}

export function TaskFilters({ query, onlyMine, canFilterMine }: Props) {
  const t = useTranslations("Tasks");
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(query);
  const [seen, setSeen] = useState(query);

  // The URL changed from outside (back/forward, shared link): show it.
  if (query !== seen) {
    setSeen(query);
    if (query !== q.trim()) setQ(query);
  }

  const go = (nextQ: string, nextMine: boolean) => {
    const qs = filterQuery(nextQ, nextMine);
    startTransition(() =>
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }),
    );
  };

  // Debounce typing; skip when the URL already holds the value.
  useEffect(() => {
    if (q.trim() === query) return;
    const id = setTimeout(() => go(q, onlyMine), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-4" aria-busy={pending}>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        className="w-64 border border-line bg-white px-3 py-2 text-sm text-ink"
      />
      <label
        className={`flex items-center gap-2 text-sm ${canFilterMine ? "cursor-pointer text-ink" : "text-ink-muted"}`}
        title={canFilterMine ? undefined : t("onlyMineUnavailable")}
      >
        <input
          type="checkbox"
          checked={onlyMine}
          disabled={!canFilterMine}
          onChange={(e) => go(q, e.target.checked)}
        />
        {t("onlyMine")}
      </label>
      <span role="status" className="text-xs text-ink-muted">
        {pending ? t("updating") : ""}
      </span>
    </div>
  );
}
