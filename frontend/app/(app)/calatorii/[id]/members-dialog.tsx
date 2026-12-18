"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { ErrorState } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/form";
import { Badge, Skeleton } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/labels";
import { keys, useMembers, useUser } from "@/lib/queries";
import { useSession } from "@/lib/session";
import type { MemberRole, Trip, TripMember } from "@/lib/types";
import { initials } from "@/lib/utils";

export function MembersDialog({
  open,
  onOpenChange,
  trip,
  isOwner,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  isOwner: boolean;
}) {
  const queryClient = useQueryClient();
  const { isAdmin } = useSession();
  const members = useMembers(trip.id);
  const owner = useUser(trip.userId);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("VIEWER");
  const [problem, setProblem] = useState<string>();

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.members(trip.id) });

  const add = useMutation({
    mutationFn: async () => {
      // Endpoint-ul cere id-ul contului. După e-mail poate căuta doar un admin (GET /api/users).
      const wanted = email.trim().toLowerCase();
      if (/^\d+$/.test(wanted)) return api.trips.addMember(trip.id, Number(wanted), role);
      if (!isAdmin) {
        throw new Error("Scrie ID-ul contului. Persoana îl găsește în Contul meu, la Profil.");
      }
      const found = (await api.users.list()).find((u) => u.email.toLowerCase() === wanted);
      if (!found) throw new Error("Nu există un cont Pocketrip cu acest e-mail.");
      return api.trips.addMember(trip.id, found.id, role);
    },
    onSuccess: (member) => {
      refresh();
      setEmail("");
      setProblem(undefined);
      toast.success(`${member.userEmail} are acum acces.`);
    },
    onError: (error) => setProblem(errorMessage(error)),
  });

  const change = useMutation({
    mutationFn: ({ member, next }: { member: TripMember; next: MemberRole }) =>
      api.trips.changeMemberRole(trip.id, member.userId, next),
    onSuccess: () => {
      refresh();
      toast.success("Rolul a fost schimbat.");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (member: TripMember) => api.trips.removeMember(trip.id, member.userId),
    onSuccess: (_, member) => {
      refresh();
      toast.success(`${member.userEmail} nu mai are acces.`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader
          title="Cine vede călătoria"
          description={
            isOwner ? "Adaugă pe cineva care are deja cont Pocketrip, după ID-ul contului lui." : undefined
          }
        />

        {isOwner && (
          <form
            noValidate
            className="mb-5 grid items-start gap-3 sm:grid-cols-[1fr_150px_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!email.trim()) return setProblem(isAdmin ? "Scrie un e-mail sau un ID de cont." : "Scrie ID-ul contului.");
              add.mutate();
            }}
          >
            <Field label={isAdmin ? "E-mail sau ID cont" : "ID cont"} htmlFor="m-email" error={problem}>
              <Input
                id="m-email"
                inputMode={isAdmin ? "email" : "numeric"}
                autoComplete="off"
                value={email}
                placeholder={isAdmin ? "ana@exemplu.ro" : "de ex. 12"}
                aria-invalid={!!problem}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setProblem(undefined);
                }}
              />
            </Field>
            <Field label="Rol" htmlFor="m-role">
              <NativeSelect id="m-role" value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>
                <option value="VIEWER">{ROLE_LABEL.VIEWER}</option>
                <option value="EDITOR">{ROLE_LABEL.EDITOR}</option>
              </NativeSelect>
            </Field>
            <Button type="submit" disabled={add.isPending} className="sm:mt-[27px]">
              {add.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />} Adaugă
            </Button>
          </form>
        )}

        {members.error ? (
          <ErrorState message={errorMessage(members.error)} onRetry={() => members.refetch()} />
        ) : (
          <ul className="divide-y divide-sheet-line">
            <li className="flex items-center gap-3 py-3">
              <Avatar name={owner.data?.displayName} email={owner.data?.email ?? "?"} />
              <p className="min-w-0 flex-1 truncate">
                {owner.data ? owner.data.displayName || owner.data.email : "Cel care a creat călătoria"}
              </p>
              <Badge tone="sun">Proprietar</Badge>
            </li>
            {members.isLoading && <Skeleton className="my-3 h-9 w-full" />}
            {members.data?.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar email={m.userEmail} />
                <p className="min-w-0 flex-1 truncate">{m.userEmail}</p>
                {isOwner ? (
                  <>
                    <div className="w-[150px]">
                      <NativeSelect
                        aria-label={`Rolul pentru ${m.userEmail}`}
                        value={m.role}
                        disabled={change.isPending}
                        onChange={(e) => change.mutate({ member: m, next: e.target.value as MemberRole })}
                      >
                        <option value="VIEWER">{ROLE_LABEL.VIEWER}</option>
                        <option value="EDITOR">{ROLE_LABEL.EDITOR}</option>
                      </NativeSelect>
                    </div>
                    <Button
                      variant="danger-ghost"
                      size="icon-sm"
                      aria-label={`Scoate ${m.userEmail}`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(m)}
                    >
                      <Trash2 />
                    </Button>
                  </>
                ) : (
                  <Badge>{ROLE_LABEL[m.role]}</Badge>
                )}
              </li>
            ))}
            {members.data?.length === 0 && (
              <li className="py-5 text-center font-hand text-xl text-sheet-muted">deocamdată doar proprietarul</li>
            )}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Avatar({ name, email }: { name?: string | null; email: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sheet-soft font-mono text-[12px] font-semibold">
      {initials(name, email)}
    </span>
  );
}
