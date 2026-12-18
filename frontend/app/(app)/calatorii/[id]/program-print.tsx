import { WAYPOINT_TYPE } from "@/components/waypoint-type";
import { bestOf, dayLabel, dayOf, formatMeters, formatMinutes, legBetween, timeOf, tripRange } from "@/lib/trip";
import type { RouteSegment, Trip, Waypoint } from "@/lib/types";
import { endLabel, placeLabel } from "./stop-card";

/** Programul întreg, vizibil doar la tipărire („Exportă PDF” deschide fereastra de tipărire a browserului). */
export function ProgramPrint({
  trip,
  days,
  stops,
  walk,
  car,
}: {
  trip: Trip;
  days: string[];
  stops: Waypoint[];
  walk: RouteSegment[] | undefined;
  car: RouteSegment[] | undefined;
}) {
  return (
    <div className="hidden text-[#111] print:block">
      <h1 className="text-3xl">{trip.title}</h1>
      {trip.startDate && <p className="mt-1 font-mono text-sm">{tripRange(trip)}</p>}
      {trip.description && <p className="mt-2">{trip.description}</p>}
      {days.map((day) => {
        const list = stops.filter((w) => dayOf(w.startTime) === day);
        if (!list.length) return null;
        return (
          <section key={day} className="mt-6">
            <h2 className="break-after-avoid border-b border-[#111]/30 pb-1 text-lg first-letter:uppercase">{dayLabel(day)}</h2>
            {list.map((w, i) => {
              const leg = i > 0 ? bestOf(legBetween(walk, car, list[i - 1], w)) : undefined;
              const end = endLabel(w);
              return (
                <div key={w.id} className="break-inside-avoid">
                  {leg && (
                    <p className="mt-2 pl-24 text-xs text-[#555]">
                      {formatMinutes(leg.durationMin)} {leg.mode === "WALK" ? "pe jos" : "cu mașina"}, {formatMeters(leg.distanceM)}
                    </p>
                  )}
                  <div className="mt-2 flex gap-4">
                    <p className="w-20 shrink-0 font-mono text-sm font-semibold">
                      {timeOf(w.startTime)}
                      {end && <span className="block text-xs font-normal">{end}</span>}
                    </p>
                    <div>
                      <p className="font-bold">{w.title}</p>
                      <p className="text-sm text-[#555]">
                        {[WAYPOINT_TYPE[w.type]?.label, placeLabel(w)].filter(Boolean).join(" · ")}
                      </p>
                      {w.bookingCode && <p className="font-mono text-sm">Cod: {w.bookingCode}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
