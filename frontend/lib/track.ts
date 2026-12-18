import { api } from "./api";
import type { ClientEventType } from "./types";

/** Raportează o acțiune în istoric. Nu blochează și nu deranjează utilizatorul dacă nu reușește. */
export function track(
  userId: number | undefined,
  eventType: ClientEventType,
  extra?: { tripId?: number; properties?: Record<string, unknown> },
) {
  if (!userId) return;
  api.events.record(userId, { eventType, ...extra }).catch(() => {});
}
