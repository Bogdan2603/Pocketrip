"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { keys } from "@/lib/queries";
import { useSession } from "@/lib/session";
import type { Trip } from "@/lib/types";

const schema = z
  .object({
    title: z.string().trim().min(1, "Scrie un nume.").max(255, "Maximum 255 de caractere."),
    description: z.string().trim().max(500, "Maximum 500 de caractere."),
    startDate: z.string(),
    endDate: z.string(),
  })
  .refine((v) => !v.endDate || v.startDate, { path: ["startDate"], message: "Alege și data plecării." })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "Întoarcerea nu poate fi înaintea plecării.",
  });

type Values = z.infer<typeof schema>;

const valuesOf = (trip: Trip | null): Values => ({
  title: trip?.title ?? "",
  description: trip?.description ?? "",
  startDate: trip?.startDate ?? "",
  endDate: trip?.endDate ?? "",
});

export function TripDialog({
  open,
  onOpenChange,
  trip,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = călătorie nouă */
  trip: Trip | null;
  onSaved?: (trip: Trip) => void;
}) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: valuesOf(trip) });
  const { errors } = form.formState;

  useEffect(() => {
    if (open) form.reset(valuesOf(trip));
  }, [open, trip, form]);

  const save = useMutation({
    mutationFn: (v: Values) => {
      const data = {
        title: v.title,
        description: v.description || null,
        startDate: v.startDate || null,
        endDate: v.endDate || null,
      };
      return trip ? api.trips.update(trip.id, data) : api.trips.create(user!.id, data);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: keys.trips });
      toast.success(trip ? "Călătoria a fost salvată." : `„${saved.title}” a fost creată.`);
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (error) => {
      const fields = Object.entries(fieldErrors(error));
      if (!fields.length) return void toast.error(errorMessage(error));
      fields.forEach(([name, message]) => form.setError(name as keyof Values, { message }));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader
          title={trip ? "Editează călătoria" : "Călătorie nouă"}
          description={trip ? undefined : "Datele le poți completa și mai târziu."}
        />
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="grid gap-4">
          <Field label="Nume" htmlFor="t-title" error={errors.title?.message}>
            <Input id="t-title" placeholder="Roma, 3 zile" autoFocus aria-invalid={!!errors.title} {...form.register("title")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Plecare" htmlFor="t-start" error={errors.startDate?.message}>
              <Input id="t-start" type="date" aria-invalid={!!errors.startDate} {...form.register("startDate")} />
            </Field>
            <Field label="Întoarcere" htmlFor="t-end" error={errors.endDate?.message}>
              <Input id="t-end" type="date" aria-invalid={!!errors.endDate} {...form.register("endDate")} />
            </Field>
          </div>
          <Field label="Descriere (opțional)" htmlFor="t-desc" error={errors.description?.message}>
            <Textarea id="t-desc" rows={3} aria-invalid={!!errors.description} {...form.register("description")} />
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Renunță</Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {trip ? "Salvează" : "Creează călătoria"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
