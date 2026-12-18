import type { RouteSegment, Trip, Waypoint, WaypointInput } from "./types";

// Orele vin de la backend fără fus orar, așa că lucrăm cu textul ISO, nu cu Date.

export const dayOf = (iso: string) => iso.slice(0, 10);
export const timeOf = (iso: string) => iso.slice(11, 16);

function toDate(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayIso = () => toIso(new Date());

function daysBetween(from: string, to: string) {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

/** Zilele călătoriei: intervalul ales plus orice zi în care există o oprire. */
export function tripDays(trip: Trip | undefined, waypoints: Waypoint[]) {
  const days = new Set(waypoints.map((w) => dayOf(w.startTime)));
  if (trip?.startDate) {
    const last = trip.endDate ?? trip.startDate;
    const total = Math.min(daysBetween(trip.startDate, last), 60);
    const cursor = toDate(trip.startDate);
    for (let i = 0; i <= total; i++) {
      days.add(toIso(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return [...days].sort();
}

const weekdayFmt = new Intl.DateTimeFormat("ro-RO", { weekday: "short" });
const longFmt = new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "long" });
const monthFmt = new Intl.DateTimeFormat("ro-RO", { month: "short" });

const month = (d: Date) => monthFmt.format(d).replace(".", "");

export const dayLabel = (day: string) => longFmt.format(toDate(day));
export const dayShort = (day: string) => {
  const d = toDate(day);
  return { weekday: weekdayFmt.format(d).replace(".", ""), date: `${d.getDate()} ${month(d)}` };
};

/** "12–14 mar 2027" */
export function tripRange(trip: Pick<Trip, "startDate" | "endDate">) {
  if (!trip.startDate) return "Fără dată";
  const a = toDate(trip.startDate);
  if (!trip.endDate || trip.endDate === trip.startDate) return `${a.getDate()} ${month(a)} ${a.getFullYear()}`;
  const b = toDate(trip.endDate);
  const end = `${b.getDate()} ${month(b)} ${b.getFullYear()}`;
  if (a.getFullYear() !== b.getFullYear()) return `${a.getDate()} ${month(a)} ${a.getFullYear()} – ${end}`;
  if (a.getMonth() !== b.getMonth()) return `${a.getDate()} ${month(a)} – ${end}`;
  return `${a.getDate()}–${end}`;
}

/** Numărul cu substantivul: 1 oprire, 5 opriri, 20 de opriri. */
export function count(n: number, one: string, many: string) {
  if (n === 1) return `1 ${one}`;
  const rest = n % 100;
  return n !== 0 && (rest === 0 || rest >= 20) ? `${n} de ${many}` : `${n} ${many}`;
}

export function tripPhase(trip: Trip): { label: string; tone: "blue" | "ok" | "neutral" } {
  if (!trip.startDate) return { label: "Fără dată", tone: "neutral" };
  const today = todayIso();
  const end = trip.endDate ?? trip.startDate;
  if (end < today) return { label: "Încheiată", tone: "neutral" };
  if (trip.startDate <= today) return { label: "În desfășurare", tone: "ok" };
  const left = daysBetween(today, trip.startDate);
  return { label: left === 1 ? "Mâine" : `Peste ${count(left, "zi", "zile")}`, tone: "blue" };
}

/** Viitoarele în ordinea plecării, apoi cele fără dată, apoi cele încheiate. */
export function sortTrips(trips: Trip[]) {
  const today = todayIso();
  const rank = (t: Trip) => (!t.startDate ? 1 : (t.endDate ?? t.startDate) < today ? 2 : 0);
  return [...trips].sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r) return r;
    if (rank(a) === 1) return b.createdAt.localeCompare(a.createdAt);
    const cmp = a.startDate!.localeCompare(b.startDate!);
    return rank(a) === 2 ? -cmp : cmp;
  });
}

export function formatMinutes(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatMeters(m: number) {
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

export type Leg = { walk?: RouteSegment; car?: RouteSegment };

/** Segmentul dintre două opriri consecutive, în ambele variante. */
export function legBetween(walk: RouteSegment[] | undefined, car: RouteSegment[] | undefined, a: Waypoint, b: Waypoint): Leg {
  const match = (s: RouteSegment) => s.fromWaypointId === a.id && s.toWaypointId === b.id;
  return { walk: walk?.find(match), car: car?.find(match) };
}

/** Sub 45 de minute mergem pe jos, altfel varianta principală e mașina. */
export function bestOf(leg: Leg): RouteSegment | undefined {
  if (leg.walk && (leg.walk.durationMin <= 45 || !leg.car)) return leg.walk;
  return leg.car ?? leg.walk;
}

export type PlacedWaypoint = Waypoint & { latitude: number; longitude: number };

export const hasPlace = (w: Waypoint): w is PlacedWaypoint => w.latitude != null && w.longitude != null;

export function toInput(w: Waypoint): WaypointInput {
  return {
    title: w.title,
    type: w.type,
    startTime: w.startTime,
    endTime: w.endTime,
    address: w.address,
    countryCode: w.countryCode,
    city: w.city,
    latitude: w.latitude,
    longitude: w.longitude,
    bookingCode: w.bookingCode,
  };
}
