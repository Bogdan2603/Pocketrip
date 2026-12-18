"use client";

import { useQueries } from "@tanstack/react-query";
import { ErrorState } from "@/components/page-heading";
import { Skeleton } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/api";
import { EVENT_LABEL } from "@/lib/labels";
import type { EventType } from "@/lib/types";

const TYPES = Object.keys(EVENT_LABEL) as EventType[];

/** Câte acțiuni de fiecare fel au fost azi. */
export function ActivityTab() {
  const stats = useQueries({
    queries: TYPES.map((type) => ({
      queryKey: ["event-stats", type],
      queryFn: () => api.events.countToday(type),
    })),
  });
  const failed = stats.find((s) => s.error);

  if (failed) {
    return <ErrorState message={errorMessage(failed.error)} onRetry={() => stats.forEach((s) => s.refetch())} />;
  }

  return (
    <section className="sheet p-6">
      <h2 className="font-display text-xl font-extrabold tracking-tight">Azi</h2>
      <dl className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {TYPES.map((type, i) => (
          <div key={type} className="flex items-baseline justify-between gap-4 border-b border-sheet-line py-2.5">
            <dt>{EVENT_LABEL[type]}</dt>
            <dd className="font-mono font-semibold">
              {stats[i].data ? stats[i].data.count : <Skeleton className="h-4 w-6" />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
