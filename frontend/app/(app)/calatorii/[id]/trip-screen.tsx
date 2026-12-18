"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, EllipsisVertical, FileDown, LogOut, Pencil, Plus, Trash2, Upload, Users } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ErrorState } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/misc";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/labels";
import { keys, useActivePlan, useMembers, useRoutes, useTrip, useUser, useWaypoints } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { track } from "@/lib/track";
import { count, dayLabel, dayOf, dayShort, hasPlace, legBetween, todayIso, toInput, tripDays, tripRange } from "@/lib/trip";
import type { Waypoint } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TripDialog } from "../trip-dialog";
import { MapPanel } from "./map-panel";
import { MembersDialog } from "./members-dialog";
import { ProgramPrint } from "./program-print";
import { LegRow, StopCard } from "./stop-card";
import { WaypointDialog } from "./waypoint-dialog";

const NO_STOPS: Waypoint[] = [];

export function TripScreen() {
  const params = useParams<{ id: string }>();
  const tripId = Number(params.id) || 0;
  const { user } = useSession();
  const trip = useTrip(tripId);
  const members = useMembers(tripId);

  if (!tripId) return <ErrorState message="Adresa călătoriei nu e corectă." />;
  if (trip.error) {
    return (
      <div className="grid gap-4">
        <BackLink />
        <ErrorState message={`${errorMessage(trip.error)} Poate că această călătorie a fost ștearsă.`} onRetry={() => trip.refetch()} />
      </div>
    );
  }
  if (members.error) return <ErrorState message={errorMessage(members.error)} onRetry={() => members.refetch()} />;
  if (!trip.data || !members.data || !user) return <div className="sheet h-64 animate-pulse opacity-60" />;

  const role = members.data.find((m) => m.userId === user.id)?.role;
  if (trip.data.userId !== user.id && !role) {
    return (
      <div className="grid gap-4">
        <BackLink />
        <ErrorState message="Nu ai acces la această călătorie." />
      </div>
    );
  }
  return <TripView key={tripId} tripId={tripId} />;
}

function BackLink() {
  return (
    <Link href="/calatorii" className="inline-flex w-fit items-center gap-1.5 text-[15px] text-ink-2 hover:text-ink">
      <ArrowLeft className="size-4" /> Toate călătoriile
    </Link>
  );
}

function TripView({ tripId }: { tripId: number }) {
  const { user } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();

  const trip = useTrip(tripId).data!;
  const members = useMembers(tripId);
  const waypoints = useWaypoints(tripId);
  const routes = useRoutes(tripId);
  const owner = useUser(trip.userId);
  const ownerPlan = useActivePlan(trip.userId).plan;

  const isOwner = trip.userId === user!.id;
  const role = members.data?.find((m) => m.userId === user!.id)?.role;
  const canEdit = isOwner || role === "EDITOR";
  const mapOn = !routes.locked && !routes.isLoading;

  const stops = waypoints.data ?? NO_STOPS;
  const days = useMemo(() => tripDays(trip, stops), [trip, stops]);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const today = todayIso();
  const day = chosenDay && days.includes(chosenDay) ? chosenDay : days.includes(today) ? today : days[0];
  const dayStops = useMemo(() => stops.filter((w) => dayOf(w.startTime) === day), [stops, day]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [placingId, setPlacingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Waypoint | null>(null);
  const [stopDialog, setStopDialog] = useState(false);
  const [deleting, setDeleting] = useState<Waypoint | null>(null);
  const [tripDialog, setTripDialog] = useState(false);
  const [membersDialog, setMembersDialog] = useState(false);
  const [leaving, setLeaving] = useState<"delete" | "leave" | null>(null);

  const userId = user!.id;
  useEffect(() => {
    track(userId, "TRIP_OPENED", { tripId });
  }, [userId, tripId]);

  useEffect(() => {
    document.title = `${trip.title} · Pocketrip`;
  }, [trip.title]);

  const refreshStops = () => {
    queryClient.invalidateQueries({ queryKey: keys.waypoints(tripId) });
    queryClient.invalidateQueries({ queryKey: keys.routes(tripId) });
  };

  const move = useMutation({
    mutationFn: ({ waypoint, lat, lng }: { waypoint: Waypoint; lat: number; lng: number }) =>
      api.waypoints.update(waypoint.id, { ...toInput(waypoint), latitude: lat, longitude: lng }),
    // pinul rămâne unde l-ai lăsat cât timp salvăm
    onMutate: ({ waypoint, lat, lng }) => {
      const before = queryClient.getQueryData<Waypoint[]>(keys.waypoints(tripId));
      queryClient.setQueryData<Waypoint[]>(keys.waypoints(tripId), (list) =>
        list?.map((w) => (w.id === waypoint.id ? { ...w, latitude: lat, longitude: lng } : w)),
      );
      return { before };
    },
    onSuccess: (saved) => {
      track(userId, "PIN_MOVED", { tripId, properties: { waypointId: saved.id } });
      toast.success(`Locul pentru „${saved.title}” a fost salvat.`);
    },
    onError: (error, _, context) => {
      if (context?.before) queryClient.setQueryData(keys.waypoints(tripId), context.before);
      toast.error(errorMessage(error));
    },
    onSettled: refreshStops,
  });

  const moveTo = (id: number, lat: number, lng: number) => {
    const waypoint = stops.find((w) => w.id === id);
    if (waypoint) move.mutate({ waypoint, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
  };

  const removeStop = useMutation({
    mutationFn: (w: Waypoint) => api.waypoints.remove(w.id),
    onSuccess: (_, w) => {
      refreshStops();
      if (selectedId === w.id) setSelectedId(null);
      setDeleting(null);
      toast.success(`„${w.title}” a fost ștearsă.`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const leave = useMutation({
    mutationFn: () => (isOwner ? api.trips.remove(tripId) : api.trips.removeMember(tripId, userId)),
    onSuccess: () => {
      toast.success(isOwner ? "Călătoria a fost ștearsă." : "Ai ieșit din călătorie.");
      queryClient.removeQueries({ queryKey: keys.trip(tripId) });
      queryClient.invalidateQueries({ queryKey: keys.userTrips(userId) });
      queryClient.invalidateQueries({ queryKey: keys.sharedTrips(userId) });
      router.replace("/calatorii");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const selectFromMap = (id: number) => {
    setSelectedId(id);
    document.getElementById(`oprire-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const startPlacing = (w: Waypoint) => {
    setSelectedId(w.id);
    setPlacingId(w.id);
    document.getElementById("harta")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const exportPdf = () => {
    track(userId, "PDF_EXPORTED", { tripId });
    // browserul propune titlul paginii ca nume de fișier
    document.title = trip.title;
    window.print();
  };

  const openNewStop = () => {
    setEditing(null);
    setStopDialog(true);
  };

  const codes = stops.filter((w) => w.bookingCode).length;
  const legs = routes.walk?.length ?? 0;

  return (
    <>
      <div className="print:hidden">
        <BackLink />

        <header className="mt-4 mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <h1 className="text-[34px] leading-[1.05] break-words text-ink sm:text-[44px]">{trip.title}</h1>
            <p className="eyebrow mt-3 text-ink-3">
              {[
                trip.startDate ? tripRange(trip) : null,
                count(stops.length, "oprire", "opriri"),
                codes ? count(codes, "cod salvat", "coduri salvate") : null,
                legs ? count(legs, "traseu calculat", "trasee calculate") : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {trip.description && <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{trip.description}</p>}
            {!isOwner && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[15px] text-ink-2">
                {owner.data ? `Călătoria lui ${owner.data.displayName || owner.data.email}` : "Împărțită cu tine"}
                {role && <Badge tone="sun">{ROLE_LABEL[role]}</Badge>}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            {isOwner && (
              <Button asChild variant="outline" className="text-ink">
                <Link href={`/incarca?calatorie=${tripId}`}>
                  <Upload /> Adaugă documente
                </Link>
              </Button>
            )}
            {ownerPlan?.pdfExportEnabled ? (
              <Button onClick={exportPdf} disabled={stops.length === 0}>
                <FileDown /> Exportă PDF
              </Button>
            ) : isOwner && ownerPlan ? (
              <Button asChild variant="outline" className="text-ink">
                <Link href="/cont#abonament">
                  <FileDown /> PDF din planul Basic
                </Link>
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="size-10 text-ink" aria-label="Mai multe">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setMembersDialog(true)}>
                  <Users /> Cine vede călătoria
                </DropdownMenuItem>
                {canEdit && (
                  <DropdownMenuItem onSelect={() => setTripDialog(true)}>
                    <Pencil /> Editează numele și datele
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setLeaving(isOwner ? "delete" : "leave")} className="text-bad [&_svg]:text-bad">
                  {isOwner ? <Trash2 /> : <LogOut />}
                  {isOwner ? "Șterge călătoria" : "Ieși din călătorie"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {days.length > 0 && (
          <div role="tablist" aria-label="Zilele călătoriei" className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {days.map((d) => {
              const label = dayShort(d);
              const n = stops.filter((w) => dayOf(w.startTime) === d).length;
              const on = d === day;
              return (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setChosenDay(d);
                    setSelectedId(null);
                    setPlacingId(null);
                  }}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-left transition-colors",
                    on ? "border-sun bg-sun text-[#111]" : "border-line text-ink-2 hover:border-ink/40 hover:text-ink",
                  )}
                >
                  <span className="block font-mono text-[11px] uppercase opacity-70">
                    {label.weekday} · {n}
                  </span>
                  <span className="block font-semibold whitespace-nowrap">{label.date}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className="sheet min-w-0 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-extrabold tracking-tight first-letter:uppercase">
                {day ? dayLabel(day) : "Program"}
              </h2>
              {canEdit && (
                <Button size="sm" variant="outline" onClick={openNewStop}>
                  <Plus /> Oprire
                </Button>
              )}
            </div>
            {waypoints.error ? (
              <ErrorState message={errorMessage(waypoints.error)} onRetry={() => waypoints.refetch()} />
            ) : waypoints.isLoading ? (
              <div className="grid gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-sheet-soft" />
                ))}
              </div>
            ) : dayStops.length === 0 ? (
              <div className="rounded-xl bg-sheet-soft px-5 py-10 text-center">
                <p className="font-hand text-2xl text-sheet-muted">{day ? "zi liberă" : "încă nimic aici"}</p>
                {canEdit && (
                  <Button className="mt-4" onClick={openNewStop}>
                    <Plus /> Adaugă o oprire
                  </Button>
                )}
              </div>
            ) : (
              dayStops.map((w, i) => (
                <Fragment key={w.id}>
                  {i > 0 && <LegRow leg={legBetween(routes.walk, routes.car, dayStops[i - 1], w)} />}
                  <StopCard
                    waypoint={w}
                    number={i + 1}
                    selected={w.id === selectedId}
                    canEdit={canEdit}
                    mapOn={mapOn}
                    onSelect={() => setSelectedId(w.id)}
                    onEdit={() => {
                      setEditing(w);
                      setStopDialog(true);
                    }}
                    onDelete={() => setDeleting(w)}
                    onPlace={() => startPlacing(w)}
                  />
                </Fragment>
              ))
            )}
          </section>

          <MapPanel
            tripId={tripId}
            routes={routes}
            isOwner={isOwner}
            canEdit={canEdit}
            stops={dayStops}
            allStops={stops}
            selectedId={selectedId}
            placing={dayStops.find((w) => w.id === placingId && !hasPlace(w)) ?? null}
            onCancelPlacing={() => setPlacingId(null)}
            onSelect={selectFromMap}
            onMove={moveTo}
            onPlace={(lat, lng) => {
              if (placingId) moveTo(placingId, lat, lng);
              setPlacingId(null);
            }}
          />
        </div>

        <WaypointDialog
          open={stopDialog}
          onOpenChange={setStopDialog}
          tripId={tripId}
          day={day}
          waypoint={editing}
          onSaved={(saved) => {
            setChosenDay(dayOf(saved.startTime));
            setSelectedId(saved.id);
          }}
        />
        <TripDialog open={tripDialog} onOpenChange={setTripDialog} trip={trip} />
        <MembersDialog open={membersDialog} onOpenChange={setMembersDialog} trip={trip} isOwner={isOwner} />
        <ConfirmDialog
          open={!!deleting}
          onOpenChange={(open) => !open && setDeleting(null)}
          title="Ștergi oprirea?"
          description={
            <>
              <b className="text-sheet-ink">{deleting?.title}</b> dispare din program pentru toți cei care văd călătoria.
            </>
          }
          confirmLabel="Șterge"
          pending={removeStop.isPending}
          onConfirm={() => deleting && removeStop.mutate(deleting)}
        />
        <ConfirmDialog
          open={!!leaving}
          onOpenChange={(open) => !open && setLeaving(null)}
          title={isOwner ? "Ștergi călătoria?" : "Ieși din călătorie?"}
          description={
            isOwner
              ? `„${trip.title}” dispare pentru tine și pentru toți cei cu care ai împărțit-o.`
              : "Nu o mai vezi până când proprietarul te adaugă din nou."
          }
          confirmLabel={isOwner ? "Șterge călătoria" : "Ieși"}
          pending={leave.isPending}
          onConfirm={() => leave.mutate()}
        />
      </div>

      <ProgramPrint trip={trip} days={days} stops={stops} walk={routes.walk} car={routes.car} />
    </>
  );
}
