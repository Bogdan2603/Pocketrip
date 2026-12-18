import toast from "react-hot-toast";
import { readSession, sessionStore } from "./auth-store";
import type {
  ActivityEvent,
  ClientEventType,
  CurrentSubscription,
  EventType,
  GenerationResult,
  MemberRole,
  Payment,
  Plan,
  PlanInput,
  RouteSegment,
  Subscription,
  TravelMode,
  Trip,
  TripInput,
  TripMember,
  Usage,
  User,
  AuthResponse,
  RegisterRequest,
  UserCreateRequest,
  Waypoint,
  WaypointInput,
} from "./types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const OFFLINE_MESSAGE = "Serverul nu răspunde. Pornește backend-ul (web-api) pe portul 8080.";

function messageFor(status: number, body: unknown): string {
  // GlobalExceptionHandler trimite mesajul ca text simplu.
  if (typeof body === "string") {
    const text = body.trim();
    if (text && text.length < 300 && !text.startsWith("<")) return text;
  }
  if (body && typeof body === "object" && "message" in body && typeof body.message === "string" && body.message) {
    return body.message;
  }
  if (status === 401) return "Trebuie să intri în cont.";
  if (status === 403) return "Nu ai acces aici.";
  if (status === 404) return "Nu am găsit ce căutai.";
  if (status === 409) return "Operația intră în conflict cu datele existente.";
  if (status >= 500) return OFFLINE_MESSAGE;
  return `Cererea a eșuat (${status}).`;
}

/** Tokenul nu mai e bun (expirat sau semnat cu altă cheie): închidem sesiunea. */
function expireSession() {
  sessionStore.write(null);
  toast.error("Sesiunea a expirat. Intră din nou în cont.", { id: "session-expired" });
}

async function request<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, headers, ...rest } = init ?? {};
  // /api/auth/** e deschis: acolo nu trimitem tokenul vechi.
  const publicPath = path.startsWith("/auth/");
  const session = publicPath ? null : readSession();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, OFFLINE_MESSAGE, null);
  }

  let body: unknown = null;
  if (res.status !== 204) {
    // Mesajele din GlobalExceptionHandler sunt text simplu, dar vin marcate tot ca JSON.
    const text = await res.text().catch(() => "");
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
  }

  if (res.status === 401 && session && readSession()?.token === session.token) expireSession();
  if (!res.ok) throw new ApiError(res.status, messageFor(res.status, body), body);
  return body as T;
}

export const api = {
  pricing: () => request<Plan[]>("/pricing"),

  auth: {
    /** 401 = e-mail sau parolă greșită (același mesaj pentru ambele). */
    login: (email: string, password: string) =>
      request<AuthResponse>("/auth/login", { method: "POST", json: { email, password } }),
    /** Contul pornește pe planul Free și are mereu rolul USER. */
    register: (data: RegisterRequest) => request<AuthResponse>("/auth/register", { method: "POST", json: data }),
  },

  /** Utilizatorul din token. */
  me: () => request<User>("/me"),

  plans: {
    list: () => request<Plan[]>("/plans"),
    get: (id: number) => request<Plan>(`/plans/${id}`),
    create: (plan: PlanInput) => request<Plan>("/plans", { method: "POST", json: plan }),
    update: (id: number, plan: PlanInput) => request<Plan>(`/plans/${id}`, { method: "PUT", json: plan }),
    remove: (id: number) => request<void>(`/plans/${id}`, { method: "DELETE" }),
  },

  users: {
    list: () => request<User[]>("/users"),
    get: (id: number) => request<User>(`/users/${id}`),
    create: (data: UserCreateRequest) => request<User>("/users", { method: "POST", json: data }),
    /** Un utilizator obișnuit nu își poate schimba rolul: serverul îl ignoră. */
    update: (id: number, user: Omit<User, "id" | "emailVerifiedAt">) =>
      request<User>(`/users/${id}`, { method: "PUT", json: { id, ...user } }),
    remove: (id: number) => request<void>(`/users/${id}`, { method: "DELETE" }),
    /** 404 = nu are abonament activ */
    subscription: (id: number) => request<CurrentSubscription>(`/users/${id}/subscription`),
    usage: (id: number) => request<Usage>(`/users/${id}/usage`),
    payments: (id: number) => request<Payment[]>(`/users/${id}/payments`),
    trips: (id: number) => request<Trip[]>(`/users/${id}/trips`),
    sharedTrips: (id: number) => request<Trip[]>(`/users/${id}/shared-trips`),
    events: (id: number) => request<ActivityEvent[]>(`/users/${id}/events`),
  },

  subscriptions: {
    list: () => request<Subscription[]>("/subscriptions"),
    get: (id: number) => request<Subscription>(`/subscriptions/${id}`),
    update: (id: number, sub: Omit<Subscription, "id">) =>
      request<Subscription>(`/subscriptions/${id}`, { method: "PUT", json: sub }),
    remove: (id: number) => request<void>(`/subscriptions/${id}`, { method: "DELETE" }),
    changePlan: (userId: number, planId: number) =>
      request<Subscription>(`/subscriptions/user/${userId}/change-plan`, { method: "POST", json: { planId } }),
  },

  trips: {
    get: (id: number) => request<Trip>(`/trips/${id}`),
    create: (userId: number, data: TripInput) => request<Trip>(`/users/${userId}/trips`, { method: "POST", json: data }),
    update: (id: number, data: TripInput) => request<Trip>(`/trips/${id}`, { method: "PUT", json: data }),
    remove: (id: number) => request<void>(`/trips/${id}`, { method: "DELETE" }),
    waypoints: (id: number) => request<Waypoint[]>(`/trips/${id}/waypoints`),
    /** 402 = planul proprietarului nu are hartă */
    route: (id: number, mode: TravelMode) => request<RouteSegment[]>(`/trips/${id}/route?mode=${mode}`),
    members: (id: number) => request<TripMember[]>(`/trips/${id}/members`),
    addMember: (id: number, userId: number, role: MemberRole) =>
      request<TripMember>(`/trips/${id}/members`, { method: "POST", json: { userId, role } }),
    changeMemberRole: (id: number, userId: number, role: MemberRole) =>
      request<TripMember>(`/trips/${id}/members/${userId}`, { method: "PUT", json: { role } }),
    removeMember: (id: number, userId: number) => request<void>(`/trips/${id}/members/${userId}`, { method: "DELETE" }),
  },

  waypoints: {
    create: (tripId: number, data: WaypointInput) =>
      request<Waypoint>(`/trips/${tripId}/waypoints`, { method: "POST", json: data }),
    update: (id: number, data: WaypointInput) => request<Waypoint>(`/waypoints/${id}`, { method: "PUT", json: data }),
    remove: (id: number) => request<void>(`/waypoints/${id}`, { method: "DELETE" }),
  },

  events: {
    record: (
      userId: number,
      data: { eventType: ClientEventType; tripId?: number | null; properties?: Record<string, unknown> },
    ) => request<ActivityEvent>(`/users/${userId}/events`, { method: "POST", json: data }),
    countToday: (type: EventType) =>
      request<{ type: string; count: number }>(`/events/stats/today?type=${encodeURIComponent(type)}`),
  },

  account: {
    requestEmailVerification: (userId: number) =>
      request<void>(`/users/${userId}/verify-email/request`, { method: "POST" }),
    verifyEmail: (token: string) => request<void>("/auth/verify-email", { method: "POST", json: { token } }),
    requestPasswordReset: (email: string) =>
      request<void>("/auth/password-reset/request", { method: "POST", json: { email } }),
    resetPassword: (token: string, newPassword: string) =>
      request<void>("/auth/password-reset/confirm", { method: "POST", json: { token, newPassword } }),
  },

  generations: {
    /** 201 = FREE / EXTRA; 402 = LIMIT_REACHED (aruncă ApiError cu GenerationResult în body). */
    request: (userId: number, documentsCount: number, acceptExtra: boolean) =>
      request<GenerationResult>(`/users/${userId}/generations`, {
        method: "POST",
        json: { documentsCount, acceptExtra },
      }),
  },
};

/** Erorile pe câmpuri din răspunsul 400 de validare. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.body || typeof error.body !== "object") return {};
  const fields = (error.body as { fields?: unknown }).fields;
  return fields && typeof fields === "object" ? (fields as Record<string, string>) : {};
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "A apărut o eroare neașteptată.";
}
