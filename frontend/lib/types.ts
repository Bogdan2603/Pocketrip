// Oglindesc DTO-urile din backend/web-api (ro.pocketrip.dto).

export type Plan = {
  id: number;
  name: string;
  price: number;
  /** null = nelimitat */
  maxUsesPerDay: number | null;
  /** null = nelimitat */
  maxUsesPerMonth: number | null;
  mapEnabled: boolean;
  pdfExportEnabled: boolean;
  extraPrice: number;
};

export type PlanInput = Omit<Plan, "id">;

export type Role = "USER" | "ADMIN";
export type Language = "ro" | "en";

export type User = {
  id: number;
  email: string;
  role: Role;
  displayName: string | null;
  preferredLanguage: Language;
  /** null = e-mailul nu e confirmat încă */
  emailVerifiedAt: string | null;
};

export type AuthResponse = { token: string; user: User };

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
  preferredLanguage: Language;
};

export type UserCreateRequest = {
  email: string;
  password: string;
  role?: Role;
  displayName?: string;
  preferredLanguage?: Language;
};

export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

export type Subscription = {
  id: number;
  userId: number;
  planId: number;
  startDate: string;
  endDate: string | null;
  status: SubscriptionStatus;
};

/** Abonamentul activ, cu planul inclus (GET /users/{id}/subscription). */
export type CurrentSubscription = {
  id: number;
  startDate: string;
  status: SubscriptionStatus;
  plan: Plan;
};

export type Usage = {
  usedToday: number;
  /** null = nelimitat */
  limitToday: number | null;
  usedThisMonth: number;
  /** null = nelimitat */
  limitThisMonth: number | null;
  canGenerate: boolean;
  extraPrice: number;
};

export type Trip = {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
};

export type TripInput = Pick<Trip, "title" | "description" | "startDate" | "endDate">;

export type MemberRole = "VIEWER" | "EDITOR";

export type TripMember = {
  id: number;
  tripId: number;
  userId: number;
  userEmail: string;
  role: MemberRole;
  addedAt: string;
};

export type WaypointType = "AIRPORT" | "STATION" | "HOTEL" | "ATTRACTION" | "RESTAURANT" | "EVENT" | "OTHER";

export type Waypoint = {
  id: number;
  tripId: number;
  /** null = adăugată manual */
  generationId: number | null;
  title: string;
  type: WaypointType;
  /** Ore locale, fără fus orar: 2027-03-12T14:00:00 */
  startTime: string;
  endTime: string | null;
  address: string | null;
  countryCode: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  bookingCode: string | null;
  edited: boolean;
  updatedAt: string | null;
};

/** PUT înlocuiește tot, deci trimitem mereu toate câmpurile. */
export type WaypointInput = Omit<Waypoint, "id" | "tripId" | "generationId" | "edited" | "updatedAt">;

export type TravelMode = "WALK" | "CAR";

export type RouteSegment = {
  id: number;
  fromWaypointId: number;
  fromTitle: string;
  toWaypointId: number;
  toTitle: string;
  mode: TravelMode;
  durationMin: number;
  distanceM: number;
  geometry: string;
};

export type Payment = {
  id: number;
  userId: number;
  subscriptionId: number | null;
  generationId: number | null;
  amount: number;
  purpose: "SUBSCRIPTION" | "EXTRA_GENERATION";
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  createdAt: string;
  paidAt: string | null;
};

/** Evenimentele pe care le poate raporta frontend-ul. */
export type ClientEventType =
  | "LOGIN"
  | "LOGOUT"
  | "TRIP_OPENED"
  | "EXTRA_OFFER_SHOWN"
  | "EXTRA_OFFER_DECLINED"
  | "PDF_EXPORTED"
  | "MAP_OPENED"
  | "PIN_MOVED"
  | "PRICING_VIEWED"
  | "UPGRADE_STARTED"
  | "UPGRADE_CANCELLED";

/** Plus cele pe care le scrie singur backend-ul. */
export type EventType =
  | ClientEventType
  | "DOCUMENTS_UPLOADED"
  | "WAYPOINT_EDITED"
  | "LIMIT_REACHED"
  | "EXTRA_OFFER_ACCEPTED";

export type ActivityEvent = {
  id: number;
  userId: number;
  tripId: number | null;
  eventType: EventType;
  properties: Record<string, unknown> | null;
  createdAt: string;
};

export type GenerationOutcome = "FREE" | "EXTRA" | "LIMIT_REACHED";

export type GenerationResult = {
  outcome: GenerationOutcome;
  price: number;
  generationId: number | null;
};
