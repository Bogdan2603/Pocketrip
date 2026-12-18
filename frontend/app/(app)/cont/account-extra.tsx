"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, Loader2, MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { ErrorState } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input } from "@/components/ui/form";
import { Badge, Progress, SheetTitle } from "@/components/ui/misc";
import { api, ApiError, errorMessage } from "@/lib/api";
import { EVENT_LABEL, PAYMENT_LABEL } from "@/lib/labels";
import {
  useActivePlan,
  useEvents,
  usePayments,
  usePlans,
  useSharedTrips,
  useSubscriptions,
  useTrips,
  useUsage,
} from "@/lib/queries";
import { useSession } from "@/lib/session";
import type { ActivityEvent, Payment, User } from "@/lib/types";
import { formatDate, formatDateTime, formatEuro } from "@/lib/utils";

/* ---------- Consum ---------- */

export function UsageBox({ userId }: { userId: number }) {
  const usage = useUsage(userId);
  if (!usage.data) return null;
  const { usedToday, limitToday, usedThisMonth, limitThisMonth, canGenerate, extraPrice } = usage.data;
  return (
    <div className="w-full rounded-xl bg-sheet-soft px-4 py-3 text-[14px] sm:w-64">
      <UsageLine label="Generări azi" used={usedToday} limit={limitToday} />
      <UsageLine label="Generări luna aceasta" used={usedThisMonth} limit={limitThisMonth} />
      {!canGenerate && (
        <p className="mt-2 font-semibold text-wait">Limită atinsă. Una extra costă {formatEuro(extraPrice)}.</p>
      )}
    </div>
  );
}

function UsageLine({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  return (
    <div className="mt-2 first:mt-0">
      <p className="mb-1 flex justify-between gap-3">
        <span className="text-sheet-muted">{label}</span>
        <span className="font-mono font-semibold">{limit == null ? `${used} · nelimitat` : `${used} din ${limit}`}</span>
      </p>
      {limit != null && <Progress value={used} max={limit} />}
    </div>
  );
}

/* ---------- Plăți ---------- */

export function PaymentsSection({ user }: { user: User }) {
  const { isAdmin } = useSession();
  const payments = usePayments(user.id);
  // Lista tuturor abonamentelor e doar pentru admin; altfel știm doar abonamentul activ.
  const subs = useSubscriptions(isAdmin);
  const plans = usePlans(isAdmin);
  const active = useActivePlan(user.id);

  const describe = (p: Payment) => {
    if (p.purpose === "EXTRA_GENERATION") return "Generare extra";
    if (p.subscriptionId && p.subscriptionId === active.subscription?.id) return `Abonament ${active.plan?.name}`;
    const planId = subs.data?.find((s) => s.id === p.subscriptionId)?.planId;
    const name = plans.data?.find((plan) => plan.id === planId)?.name;
    return name ? `Abonament ${name}` : "Abonament";
  };

  return (
    <section id="plati" className="sheet scroll-mt-24 p-6 sm:p-8">
      <SheetTitle>Istoric plăți</SheetTitle>
      <Loaded query={payments} empty="nicio plată încă">
        {(list) => (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-sheet-line font-mono text-[11px] tracking-wider text-sheet-muted uppercase">
                  <th className="py-2 pr-4 font-medium">Data</th>
                  <th className="py-2 pr-4 font-medium">Descriere</th>
                  <th className="py-2 pr-4 text-right font-medium">Sumă</th>
                  <th className="py-2 font-medium">Stare</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} className="border-b border-sheet-line last:border-0">
                    <td className="py-3 pr-4 font-mono text-[13px]">{formatDateTime(p.createdAt)}</td>
                    <td className="py-3 pr-4">{describe(p)}</td>
                    <td className="py-3 pr-4 text-right font-mono">{formatEuro(p.amount)}</td>
                    <td className="py-3">
                      <Badge tone={PAYMENT_LABEL[p.status]?.tone}>{PAYMENT_LABEL[p.status]?.label ?? p.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loaded>
    </section>
  );
}

/* ---------- Activitate ---------- */

const PAGE = 8;

export function ActivitySection({ user }: { user: User }) {
  const events = useEvents(user.id);
  const trips = useTrips(user.id);
  const shared = useSharedTrips(user.id);
  const [shown, setShown] = useState(PAGE);

  const tripTitle = (e: ActivityEvent) =>
    [...(trips.data ?? []), ...(shared.data ?? [])].find((t) => t.id === e.tripId)?.title;

  return (
    <section id="activitate" className="sheet scroll-mt-24 p-6 sm:p-8">
      <SheetTitle>Activitate</SheetTitle>
      <Loaded query={events} empty="liniște deocamdată">
        {(list) => (
          <>
            <ul className="mt-4 divide-y divide-sheet-line">
              {list.slice(0, shown).map((e) => (
                <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                  <span>
                    {EVENT_LABEL[e.eventType] ?? e.eventType}
                    {tripTitle(e) && <span className="text-sheet-muted"> · {tripTitle(e)}</span>}
                  </span>
                  <span className="font-mono text-[13px] text-sheet-muted">{formatDateTime(e.createdAt)}</span>
                </li>
              ))}
            </ul>
            {list.length > shown && (
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setShown((n) => n + 20)}>
                Arată mai multe
              </Button>
            )}
          </>
        )}
      </Loaded>
    </section>
  );
}

function Loaded<T>({
  query,
  empty,
  children,
}: {
  query: { data?: T[]; error: Error | null; isLoading: boolean; refetch: () => unknown };
  empty: string;
  children: (list: T[]) => ReactNode;
}) {
  if (query.error) {
    return (
      <div className="mt-5">
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      </div>
    );
  }
  if (!query.data) {
    return (
      <div className="mt-5 grid gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-11 animate-pulse rounded-lg bg-sheet-soft" />
        ))}
      </div>
    );
  }
  if (!query.data.length) {
    return <p className="mt-5 rounded-xl bg-sheet-soft p-5 text-center font-hand text-xl text-sheet-muted">{empty}</p>;
  }
  return children(query.data);
}

/* ---------- Securitate ---------- */

export function SecuritySection({ user }: { user: User }) {
  // 409 la trimitere = e-mailul era deja confirmat (profilul din sesiune poate fi mai vechi).
  const [confirmedNow, setConfirmedNow] = useState(false);
  const verified = !!user.emailVerifiedAt || confirmedNow;

  const verify = useMutation({
    mutationFn: () => api.account.requestEmailVerification(user.id),
    onSuccess: () => toast.success(`Ți-am trimis un link la ${user.email}.`),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) setConfirmedNow(true);
      else toast.error(errorMessage(error));
    },
  });

  const reset = useMutation({
    mutationFn: () => api.account.requestPasswordReset(user.email),
    onSuccess: () => toast.success(`Ți-am trimis linkul de schimbare a parolei la ${user.email}.`),
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <section id="securitate" className="sheet scroll-mt-24 p-6 sm:p-8">
      <SheetTitle>Securitate</SheetTitle>
      <div className="mt-4 divide-y divide-sheet-line">
        <Row
          title="Confirmarea e-mailului"
          text={user.emailVerifiedAt ? `${user.email} · confirmat pe ${formatDate(user.emailVerifiedAt)}` : user.email}
        >
          {verified ? (
            <Badge tone="ok">
              <Check /> E-mail confirmat
            </Badge>
          ) : (
            <Button variant="outline" disabled={verify.isPending} onClick={() => verify.mutate()}>
              {verify.isPending ? <Loader2 className="animate-spin" /> : <MailCheck />} Trimite linkul
            </Button>
          )}
        </Row>
        <Row title="Parolă" text="Primești pe e-mail un link valabil o oră.">
          <Button variant="outline" disabled={reset.isPending} onClick={() => reset.mutate()}>
            {reset.isPending ? <Loader2 className="animate-spin" /> : <KeyRound />} Schimbă parola
          </Button>
        </Row>
      </div>
    </section>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="truncate text-[15px] text-sheet-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}

/* ---------- Ștergerea contului ---------- */

export function DeleteSection({ user }: { user: User }) {
  const { signOut } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === user.email.toLowerCase();

  const remove = useMutation({
    mutationFn: () => api.users.remove(user.id),
    onSuccess: () => {
      signOut();
      queryClient.clear();
      toast.success("Contul a fost șters.");
      router.replace("/");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <section id="sterge" className="sheet scroll-mt-24 border-l-4 border-bad p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <SheetTitle>Șterge contul</SheetTitle>
          <p className="mt-1 text-[15px] text-sheet-muted">
            Dispar definitiv călătoriile, abonamentele, plățile și istoricul tău.
          </p>
        </div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Șterge contul
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setTyped("");
        }}
        title="Ștergi contul definitiv?"
        description="Nu se poate anula. Călătoriile împărțite cu alții dispar și pentru ei."
        confirmLabel="Șterge contul"
        pending={remove.isPending}
        onConfirm={() => (matches ? remove.mutate() : toast.error("Scrie e-mailul contului ca să confirmi."))}
      >
        <Field label={`Scrie ${user.email} ca să confirmi`} htmlFor="delete-email">
          <Input id="delete-email" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </section>
  );
}
