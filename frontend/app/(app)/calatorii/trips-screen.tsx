"use client";

import { ArrowRight, CalendarDays, Luggage, Plus, Upload, Users } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorState, PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api";
import { useSharedTrips, useTrips, useUser } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { count, sortTrips, tripDays, tripPhase, tripRange } from "@/lib/trip";
import type { Trip } from "@/lib/types";
import { TripDialog } from "./trip-dialog";

export function TripsScreen() {
  const { user } = useSession();
  const router = useRouter();
  const trips = useTrips(user?.id);
  const shared = useSharedTrips(user?.id);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <PageHeading
        eyebrow="Programele tale"
        title="Călătorii"
        actions={
          <>
            <Button variant="outline" className="text-ink" onClick={() => setDialogOpen(true)}>
              <Plus /> Călătorie goală
            </Button>
            <Button asChild>
              <Link href="/incarca">
                <Upload /> Încarcă documente
              </Link>
            </Button>
          </>
        }
      />

      {trips.error ? (
        <ErrorState message={errorMessage(trips.error)} onRetry={() => trips.refetch()} />
      ) : trips.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="sheet h-[180px] animate-pulse opacity-60" />
          ))}
        </div>
      ) : trips.data?.length ? (
        <TripGrid trips={sortTrips(trips.data)} />
      ) : (
        <div className="sheet flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-route/10 text-route">
            <Luggage className="size-6" />
          </span>
          <p className="mt-4 font-display text-xl font-extrabold tracking-tight">Încă n-ai nicio călătorie</p>
          <p className="mt-1 font-hand text-xl text-sheet-muted">prima e mereu cea mai frumoasă</p>
          <Button className="mt-5" onClick={() => setDialogOpen(true)}>
            <Plus /> Creează prima călătorie
          </Button>
        </div>
      )}

      {shared.error ? (
        <div className="mt-10">
          <ErrorState message={errorMessage(shared.error)} onRetry={() => shared.refetch()} />
        </div>
      ) : shared.data?.length ? (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl text-ink">Împărțite cu tine</h2>
          <TripGrid trips={sortTrips(shared.data)} shared />
        </section>
      ) : null}

      <TripDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        trip={null}
        onSaved={(trip) => router.push(`/calatorii/${trip.id}`)}
      />
    </>
  );
}

function TripGrid({ trips, shared }: { trips: Trip[]; shared?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {trips.map((trip, i) => (
        <motion.li
          key={trip.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.03 } }}
        >
          <TripCard trip={trip} shared={shared} />
        </motion.li>
      ))}
    </ul>
  );
}

function TripCard({ trip, shared }: { trip: Trip; shared?: boolean }) {
  const phase = tripPhase(trip);
  const days = trip.startDate ? tripDays(trip, []).length : 0;
  return (
    <Link
      href={`/calatorii/${trip.id}`}
      className="sheet group flex h-full min-h-[172px] flex-col p-5 transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-3">
        <Badge tone={phase.tone}>{phase.label}</Badge>
        <ArrowRight className="size-5 text-sheet-muted transition-transform group-hover:translate-x-1 group-hover:text-route" />
      </div>
      <p className="mt-3 line-clamp-2 font-display text-xl leading-tight font-extrabold tracking-tight">{trip.title}</p>
      {trip.description && <p className="mt-1.5 line-clamp-2 text-[15px] text-sheet-muted">{trip.description}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 font-mono text-[12px] text-sheet-muted">
        {trip.startDate && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" /> {tripRange(trip)}
          </span>
        )}
        {days > 0 && <span>{count(days, "zi", "zile")}</span>}
        {shared && <OwnerTag userId={trip.userId} />}
      </div>
    </Link>
  );
}

function OwnerTag({ userId }: { userId: number }) {
  const owner = useUser(userId);
  if (!owner.data) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Users className="size-3.5" /> {owner.data.displayName || owner.data.email}
    </span>
  );
}
