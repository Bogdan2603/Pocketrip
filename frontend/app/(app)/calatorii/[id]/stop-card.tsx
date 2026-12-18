"use client";

import { Car, Copy, Footprints, MapPinOff, MapPinPlus, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { WAYPOINT_TYPE, WaypointIcon } from "@/components/waypoint-type";
import { bestOf, dayOf, dayShort, formatMeters, formatMinutes, hasPlace, timeOf, type Leg } from "@/lib/trip";
import type { RouteSegment, Waypoint } from "@/lib/types";
import { cn } from "@/lib/utils";

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code);
    toast.success(`Codul ${code} a fost copiat.`);
  } catch {
    toast.error("Nu am putut copia codul.");
  }
}

/** Ora de sfârșit; dacă e în altă zi, arătăm ziua. */
export function endLabel(w: Waypoint) {
  if (!w.endTime) return null;
  return dayOf(w.endTime) === dayOf(w.startTime) ? timeOf(w.endTime) : dayShort(dayOf(w.endTime)).date;
}

export function placeLabel(w: Waypoint) {
  return [w.address, [w.city, w.countryCode].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
}

export function StopCard({
  waypoint: w,
  number,
  selected,
  canEdit,
  mapOn,
  onSelect,
  onEdit,
  onDelete,
  onPlace,
}: {
  waypoint: Waypoint;
  number: number;
  selected: boolean;
  canEdit: boolean;
  /** planul are hartă */
  mapOn: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPlace: () => void;
}) {
  const place = placeLabel(w);
  const end = endLabel(w);

  return (
    <article
      id={`oprire-${w.id}`}
      className={cn(
        "group relative flex scroll-mt-24 gap-3 rounded-xl border bg-white p-3.5 transition-[border-color,box-shadow]",
        selected ? "border-sun ring-2 ring-sun/45" : "border-sheet-line hover:border-[#cdd2de]",
      )}
    >
      <div className="w-[50px] shrink-0 pt-0.5 font-mono text-[14px] leading-tight font-semibold text-route">
        {timeOf(w.startTime)}
        {end && <span className="block text-[11px] font-normal text-sheet-muted">{end}</span>}
      </div>
      <WaypointIcon type={w.type} />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] tracking-[0.12em] text-sheet-muted uppercase">
          {WAYPOINT_TYPE[w.type]?.label ?? w.type}
        </p>
        {/* butonul acoperă tot cardul; acțiunile stau deasupra lui */}
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className="block max-w-full cursor-pointer text-left leading-snug font-bold break-words after:absolute after:inset-0 after:rounded-xl"
        >
          <span className="sr-only">Oprirea {number}: </span>
          {w.title}
        </button>
        {place && <p className="text-[14px] text-sheet-muted">{place}</p>}
        <div className="relative mt-2 flex flex-wrap items-center gap-1.5 empty:hidden">
          {w.bookingCode && (
            <button
              type="button"
              onClick={() => copyCode(w.bookingCode!)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-sheet-soft px-2 py-0.5 font-mono text-[12px] hover:bg-[#e9edf5]"
              aria-label={`Copiază codul ${w.bookingCode}`}
            >
              {w.bookingCode} <Copy className="size-3 text-sheet-muted" />
            </button>
          )}
          {w.edited && <Badge tone="neutral">Editat</Badge>}
          {mapOn &&
            !hasPlace(w) &&
            (canEdit ? (
              <button
                type="button"
                onClick={onPlace}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wait/14 px-2.5 py-0.5 text-[12px] font-semibold text-[#7c5306] hover:bg-wait/25"
              >
                <MapPinPlus className="size-3.5" /> Pune pe hartă
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[12px] text-sheet-muted">
                <MapPinOff className="size-3.5" /> fără loc pe hartă
              </span>
            ))}
        </div>
      </div>
      {canEdit && (
        <div className="relative flex shrink-0 flex-col gap-1 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <Button variant="ghost" size="icon-sm" aria-label={`Editează ${w.title}`} onClick={onEdit}>
            <Pencil />
          </Button>
          <Button variant="danger-ghost" size="icon-sm" aria-label={`Șterge ${w.title}`} onClick={onDelete}>
            <Trash2 />
          </Button>
        </div>
      )}
    </article>
  );
}

const modeText = (s: RouteSegment) => `${formatMinutes(s.durationMin)} ${s.mode === "WALK" ? "pe jos" : "cu mașina"}`;

/** Deplasarea dintre două opriri: varianta principală și, mic, cealaltă. */
export function LegRow({ leg }: { leg: Leg }) {
  const best = bestOf(leg);
  const other = best === leg.walk ? leg.car : leg.walk;
  const Icon = best?.mode === "CAR" ? Car : Footprints;
  return (
    <div className="flex items-stretch gap-3 px-3.5">
      <div className="w-[50px] shrink-0" />
      <div className="flex w-9 shrink-0 justify-center">
        <span className={cn("border-l-2 border-dotted", best ? "min-h-10 border-route/45" : "min-h-4 border-sheet-line")} />
      </div>
      {best && (
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 py-1.5 text-[13px] text-sheet-muted">
          <Icon className="size-3.5 shrink-0 text-route" />
          <span className="font-semibold text-sheet-ink">
            {modeText(best)} · {formatMeters(best.distanceM)}
          </span>
          {other && <span>sau {modeText(other)}</span>}
        </p>
      )}
    </div>
  );
}
