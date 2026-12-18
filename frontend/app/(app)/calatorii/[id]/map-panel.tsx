"use client";

import { ArrowLeft, ArrowRight, Lock, Minus, Navigation, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ErrorState } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { WaypointIcon } from "@/components/waypoint-type";
import { errorMessage } from "@/lib/api";
import type { useRoutes } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { track } from "@/lib/track";
import { bestOf, count, formatMinutes, hasPlace, legBetween, timeOf } from "@/lib/trip";
import type { Waypoint } from "@/lib/types";
import { placeLabel } from "./stop-card";
import type { MapControls, MapStop } from "./trip-map";

// Leaflet are nevoie de `window`, deci harta se încarcă doar în browser.
const TripMap = dynamic(() => import("./trip-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-[#EAF0E6]" />,
});

export function MapPanel({
  tripId,
  routes,
  isOwner,
  canEdit,
  stops,
  allStops,
  selectedId,
  placing,
  onCancelPlacing,
  onSelect,
  onMove,
  onPlace,
}: {
  tripId: number;
  routes: ReturnType<typeof useRoutes>;
  isOwner: boolean;
  canEdit: boolean;
  /** opririle zilei, în ordine */
  stops: Waypoint[];
  allStops: Waypoint[];
  selectedId: number | null;
  /** oprirea căreia îi alegem locul */
  placing: Waypoint | null;
  onCancelPlacing: () => void;
  onSelect: (id: number) => void;
  onMove: (id: number, lat: number, lng: number) => void;
  onPlace: (lat: number, lng: number) => void;
}) {
  const { user } = useSession();
  const [controls, setControls] = useState<MapControls | null>(null);

  const placed = useMemo<MapStop[]>(
    () => stops.flatMap((waypoint, i) => (hasPlace(waypoint) ? [{ waypoint, number: i + 1 }] : [])),
    [stops],
  );
  const segments = useMemo(
    () => placed.slice(1).map((s, i) => bestOf(legBetween(routes.walk, routes.car, placed[i].waypoint, s.waypoint))),
    [placed, routes.walk, routes.car],
  );

  const open = !routes.locked && !routes.isLoading;
  const userId = user?.id;
  useEffect(() => {
    if (open) track(userId, "MAP_OPENED", { tripId });
  }, [open, userId, tripId]);

  if (routes.locked) return <LockedMap isOwner={isOwner} />;

  const index = placed.findIndex((s) => s.waypoint.id === selectedId);
  const selected = index >= 0 ? placed[index].waypoint : null;
  const travel = segments.reduce((sum, s) => sum + (s?.durationMin ?? 0), 0);
  const anywhere = allStops.find(hasPlace);

  return (
    <section id="harta" aria-label="Harta zilei" className="min-w-0 scroll-mt-24 lg:sticky lg:top-24">
      {routes.error && (
        <div className="mb-4">
          <ErrorState message={`Traseele: ${errorMessage(routes.error)}`} onRetry={() => routes.refetch()} />
        </div>
      )}
      <div className="sheet relative isolate h-[70vh] min-h-[420px] overflow-hidden lg:h-[calc(100vh-130px)]">
        <TripMap
          stops={placed}
          segments={segments}
          selectedId={selectedId}
          placing={!!placing}
          fallback={anywhere ? [anywhere.latitude, anywhere.longitude] : undefined}
          onSelect={onSelect}
          onMove={canEdit ? onMove : undefined}
          onPlace={onPlace}
          onReady={setControls}
        />

        {/* sus: rezumatul zilei și zoom */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-start justify-between gap-3">
          {placing ? (
            <div className="sheet pointer-events-auto flex items-center gap-3 px-4 py-2.5 text-[14px]">
              <span>
                Apasă pe hartă unde e <b>{placing.title}</b>
              </span>
              <Button size="sm" variant="outline" onClick={onCancelPlacing}>
                Renunță
              </Button>
            </div>
          ) : (
            <div className="sheet px-4 py-2.5">
              <p className="text-[14px] font-semibold">{count(placed.length, "oprire pe hartă", "opriri pe hartă")}</p>
              <p className="font-mono text-[12px] text-sheet-muted">
                {travel > 0 ? `${formatMinutes(travel)} pe drum` : "niciun traseu"}
              </p>
            </div>
          )}
          <div className="sheet pointer-events-auto flex flex-col">
            <Button variant="ghost" size="icon" aria-label="Mărește harta" onClick={() => controls?.zoomIn()}>
              <Plus />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Micșorează harta" onClick={() => controls?.zoomOut()}>
              <Minus />
            </Button>
          </div>
        </div>

        {/* jos: oprirea selectată */}
        {selected && (
          <div className="sheet absolute inset-x-3 bottom-6 z-[1000] p-3.5">
            <div className="flex items-start gap-3">
              <WaypointIcon type={selected.type} />
              <div className="min-w-0 flex-1">
                <p className="truncate leading-snug font-bold">
                  <span className="mr-2 font-mono text-[13px] text-route">{timeOf(selected.startTime)}</span>
                  {selected.title}
                </p>
                <p className="truncate text-[13px] text-sheet-muted">{placeLabel(selected) || "fără adresă"}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Button asChild size="sm" className="flex-1">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation /> Navighează până aici
                </a>
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Oprirea dinainte"
                disabled={index === 0}
                onClick={() => onSelect(placed[index - 1].waypoint.id)}
              >
                <ArrowLeft />
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Oprirea următoare"
                disabled={index === placed.length - 1}
                onClick={() => onSelect(placed[index + 1].waypoint.id)}
              >
                <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </div>
      {canEdit && placed.length > 0 && (
        <p className="mt-2 text-[13px] text-ink-3">Tragi un pin ca să-i corectezi locul. Traseul se recalculează.</p>
      )}
    </section>
  );
}

function LockedMap({ isOwner }: { isOwner: boolean }) {
  return (
    <section className="sheet flex flex-col items-center px-6 py-14 text-center lg:sticky lg:top-24">
      <span className="grid size-14 place-items-center rounded-2xl bg-route/10 text-route">
        <Lock className="size-6" />
      </span>
      <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight">Harta e în planul Premium</h2>
      <p className="mt-1.5 max-w-sm text-[15px] text-sheet-muted">
        Opririle zilei legate pe hartă, cu durata fiecărui drum, pe jos și cu mașina.
      </p>
      {isOwner ? (
        <Button asChild className="mt-5">
          <Link href="/cont#abonament">Vezi planurile</Link>
        </Button>
      ) : (
        <p className="mt-4 text-[14px] text-sheet-muted">Depinde de planul proprietarului.</p>
      )}
    </section>
  );
}
