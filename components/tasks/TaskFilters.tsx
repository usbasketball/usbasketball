"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

interface Props {
  query: string;
  onlyMine: boolean;
  canFilterMine: boolean;
}

export function TaskFilters({ query, onlyMine, canFilterMine }: Props) {
  const t = useTranslations("Tasks");
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(query);

  const go = (nextQ: string, nextMine: boolean) => {
    const p = new URLSearchParams();
    if (nextQ.trim()) p.set("q", nextQ.trim());
    if (nextMine) p.set("mine", "1");
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Debounce typing; skip when the URL already holds the value.
  useEffect(() => {
    if (q.trim() === query) return;
    const id = setTimeout(() => go(q, onlyMine), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        className="w-64 border border-line bg-white px-3 py-2 text-sm text-ink"
      />
      {canFilterMine && (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => go(q, e.target.checked)}
          />
          {t("onlyMine")}
        </label>
      )}
    </div>
  );
}
