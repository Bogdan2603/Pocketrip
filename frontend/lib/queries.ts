"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "./api";
import { useSession } from "./session";
import type { Subscription, TravelMode } from "./types";

export const keys = {
  pricing: ["pricing"] as const,
  plans: ["plans"] as const,
  users: ["users"] as const,
  subscriptions: ["subscriptions"] as const,
  currentSubscription: (userId: number) => ["subscriptions", "current", userId] as const,
  usage: (userId: number) => ["usage", userId] as const,
  payments: (userId: number) => ["payments", userId] as const,
  events: (userId: number) => ["events", userId] as const,
  trips: ["trips"] as const,
  userTrips: (userId: number) => ["trips", "of", userId] as const,
  sharedTrips: (userId: number) => ["trips", "shared", userId] as const,
  trip: (id: number) => ["trips", id] as const,
  waypoints: (tripId: number) => ["trips", tripId, "waypoints"] as const,
  routes: (tripId: number) => ["trips", tripId, "route"] as const,
  route: (tripId: number, mode: TravelMode) => ["trips", tripId, "route", mode] as const,
  members: (tripId: number) => ["trips", tripId, "members"] as const,
};

export function usePricing() {
  return useQuery({ queryKey: keys.pricing, queryFn: api.pricing, staleTime: 60_000 });
}

/* Planurile (cu cele șterse), toți utilizatorii și toate abonamentele: doar pentru ADMIN. */

export function usePlans(enabled = true) {
  return useQuery({ queryKey: keys.plans, queryFn: api.plans.list, enabled });
}

export function useUsers(enabled = true) {
  return useQuery({ queryKey: keys.users, queryFn: api.users.list, enabled });
}

/** Datele altui cont le poate citi doar un admin; un utilizator obișnuit doar pe ale lui. */
function useCanRead(userId: number | undefined) {
  const { user, isAdmin } = useSession();
  return !!userId && !!user && (isAdmin || user.id === userId);
}

/** Pentru alt cont decât al tău, fără rol de admin, nu întreabă serverul (ar da 403) și `data` rămâne gol. */
export function useUser(id: number | undefined) {
  const { user } = useSession();
  const allowed = useCanRead(id);
  const self = !!id && user?.id === id;
  return useQuery({
    queryKey: ["users", id],
    queryFn: () => api.users.get(id!),
    enabled: allowed && !self,
    initialData: self ? user : undefined,
  });
}

export function useSubscriptions(enabled = true) {
  return useQuery({ queryKey: keys.subscriptions, queryFn: api.subscriptions.list, enabled });
}

export function useUsage(userId: number | undefined) {
  return useQuery({ queryKey: keys.usage(userId ?? 0), queryFn: () => api.users.usage(userId!), enabled: !!userId });
}

export function usePayments(userId: number) {
  return useQuery({ queryKey: keys.payments(userId), queryFn: () => api.users.payments(userId) });
}

export function useEvents(userId: number) {
  return useQuery({ queryKey: keys.events(userId), queryFn: () => api.users.events(userId), staleTime: 0 });
}

export function useTrips(userId: number | undefined) {
  return useQuery({ queryKey: keys.userTrips(userId ?? 0), queryFn: () => api.users.trips(userId!), enabled: !!userId });
}

export function useSharedTrips(userId: number | undefined) {
  return useQuery({
    queryKey: keys.sharedTrips(userId ?? 0),
    queryFn: () => api.users.sharedTrips(userId!),
    enabled: !!userId,
  });
}

export function useTrip(id: number) {
  return useQuery({ queryKey: keys.trip(id), queryFn: () => api.trips.get(id), enabled: id > 0 });
}

export function useWaypoints(tripId: number) {
  return useQuery({ queryKey: keys.waypoints(tripId), queryFn: () => api.trips.waypoints(tripId), enabled: tripId > 0 });
}

export function useMembers(tripId: number) {
  return useQuery({ queryKey: keys.members(tripId), queryFn: () => api.trips.members(tripId), enabled: tripId > 0 });
}

/** Traseul calculat de backend, pe jos și cu mașina. `locked` = planul proprietarului nu are hartă. */
export function useRoutes(tripId: number) {
  const walk = useQuery({
    queryKey: keys.route(tripId, "WALK"),
    queryFn: () => api.trips.route(tripId, "WALK"),
    enabled: tripId > 0,
  });
  const locked = walk.error instanceof ApiError && (walk.error.status === 402 || walk.error.status === 404);
  const car = useQuery({
    queryKey: keys.route(tripId, "CAR"),
    queryFn: () => api.trips.route(tripId, "CAR"),
    enabled: tripId > 0 && walk.isSuccess,
  });
  return {
    walk: walk.data,
    car: car.data,
    locked,
    isLoading: walk.isLoading,
    error: locked ? null : walk.error,
    refetch: walk.refetch,
  };
}

/** Abonamentele unui utilizator, cel activ primul, apoi cele mai noi. */
export function sortUserSubscriptions(subs: Subscription[] | undefined, userId: number | undefined) {
  if (!subs || !userId) return [];
  return subs
    .filter((s) => s.userId === userId)
    .sort((a, b) => {
      if (a.status === "ACTIVE" && b.status !== "ACTIVE") return -1;
      if (b.status === "ACTIVE" && a.status !== "ACTIVE") return 1;
      return b.startDate.localeCompare(a.startDate) || b.id - a.id;
    });
}

/** Abonamentul activ al utilizatorului, cu tot cu plan. */
export function useActivePlan(userId: number | undefined) {
  const allowed = useCanRead(userId);
  const current = useQuery({
    queryKey: keys.currentSubscription(userId ?? 0),
    queryFn: () => api.users.subscription(userId!),
    enabled: allowed,
  });
  // 404 = nu are abonament activ (nu e o eroare de afișat).
  const none = current.error instanceof ApiError && current.error.status === 404;
  const subscription = none ? null : (current.data ?? null);

  return {
    subscription,
    plan: subscription?.plan ?? null,
    isLoading: current.isLoading,
    error: none ? null : current.error,
  };
}
