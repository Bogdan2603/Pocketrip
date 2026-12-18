import type { EventType, MemberRole, Payment, SubscriptionStatus } from "./types";

export const STATUS_LABEL: Record<SubscriptionStatus, { label: string; tone: "ok" | "neutral" | "bad" }> = {
  ACTIVE: { label: "Activ", tone: "ok" },
  EXPIRED: { label: "Expirat", tone: "neutral" },
  CANCELLED: { label: "Anulat", tone: "bad" },
};

export const PAYMENT_LABEL: Record<Payment["status"], { label: string; tone: "ok" | "wait" | "bad" | "neutral" }> = {
  PAID: { label: "Plătit", tone: "ok" },
  PENDING: { label: "În așteptare", tone: "wait" },
  FAILED: { label: "Eșuat", tone: "bad" },
  CANCELLED: { label: "Anulat", tone: "neutral" },
};

export const ROLE_LABEL: Record<MemberRole, string> = {
  VIEWER: "Poate vedea",
  EDITOR: "Poate edita",
};

export const EVENT_LABEL: Record<EventType, string> = {
  LOGIN: "Intrare în cont",
  LOGOUT: "Ieșire din cont",
  TRIP_OPENED: "Călătorie deschisă",
  DOCUMENTS_UPLOADED: "Documente încărcate",
  WAYPOINT_EDITED: "Oprire modificată",
  LIMIT_REACHED: "Limită atinsă",
  EXTRA_OFFER_SHOWN: "Ofertă extra afișată",
  EXTRA_OFFER_ACCEPTED: "Ofertă extra acceptată",
  EXTRA_OFFER_DECLINED: "Ofertă extra refuzată",
  PDF_EXPORTED: "PDF exportat",
  MAP_OPENED: "Hartă deschisă",
  PIN_MOVED: "Pin mutat pe hartă",
  PRICING_VIEWED: "Prețuri văzute",
  UPGRADE_STARTED: "Schimbare de plan începută",
  UPGRADE_CANCELLED: "Schimbare de plan abandonată",
};
