import { Bus, Hotel, Landmark, MapPin, Plane, Ticket, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { WaypointType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const WAYPOINT_TYPE: Record<WaypointType, { label: string; icon: LucideIcon; className: string }> = {
  AIRPORT: { label: "Aeroport", icon: Plane, className: "bg-cat-flight/12 text-cat-flight" },
  STATION: { label: "Gară / autogară", icon: Bus, className: "bg-cat-flight/12 text-cat-flight" },
  HOTEL: { label: "Cazare", icon: Hotel, className: "bg-cat-stay/12 text-cat-stay" },
  ATTRACTION: { label: "Obiectiv", icon: Landmark, className: "bg-cat-sight/12 text-cat-sight" },
  RESTAURANT: { label: "Restaurant", icon: UtensilsCrossed, className: "bg-cat-food/14 text-cat-food" },
  EVENT: { label: "Eveniment", icon: Ticket, className: "bg-cat-food/14 text-cat-food" },
  OTHER: { label: "Altceva", icon: MapPin, className: "bg-[#111]/[0.06] text-sheet-muted" },
};

export const WAYPOINT_TYPES = Object.keys(WAYPOINT_TYPE) as WaypointType[];

export function WaypointIcon({ type, className }: { type: WaypointType; className?: string }) {
  const { icon: Icon, className: tone } = WAYPOINT_TYPE[type] ?? WAYPOINT_TYPE.OTHER;
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]", tone, className)}>
      <Icon />
    </span>
  );
}
