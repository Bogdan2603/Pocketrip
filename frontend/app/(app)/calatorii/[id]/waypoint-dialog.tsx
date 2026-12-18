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
import { Field, Input, NativeSelect } from "@/components/ui/form";
import { WAYPOINT_TYPE, WAYPOINT_TYPES } from "@/components/waypoint-type";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { keys } from "@/lib/queries";
import type { Waypoint, WaypointInput } from "@/lib/types";

const schema = z
  .object({
    title: z.string().trim().min(1, "Scrie un nume.").max(255, "Maximum 255 de caractere."),
    type: z.enum(["AIRPORT", "STATION", "HOTEL", "ATTRACTION", "RESTAURANT", "EVENT", "OTHER"]),
    startTime: z.string().min(1, "Alege ziua și ora."),
    endTime: z.string(),
    address: z.string().trim().max(500, "Maximum 500 de caractere."),
    city: z.string().trim().max(100, "Maximum 100 de caractere."),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^([A-Z]{2})?$/, "Două litere, ex. IT."),
    bookingCode: z.string().trim().max(100, "Maximum 100 de caractere."),
  })
  .refine((v) => !v.endTime || !v.startTime || v.endTime >= v.startTime, {
    path: ["endTime"],
    message: "Sfârșitul nu poate fi înaintea începutului.",
  });

type Values = z.infer<typeof schema>;

function valuesOf(w: Waypoint | null, day: string | undefined): Values {
  return {
    title: w?.title ?? "",
    type: w?.type ?? "ATTRACTION",
    startTime: w ? w.startTime.slice(0, 16) : day ? `${day}T09:00` : "",
    endTime: w?.endTime?.slice(0, 16) ?? "",
    address: w?.address ?? "",
    city: w?.city ?? "",
    countryCode: w?.countryCode ?? "",
    bookingCode: w?.bookingCode ?? "",
  };
}

export function WaypointDialog({
  open,
  onOpenChange,
  tripId,
  day,
  waypoint,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: number;
  /** ziua propusă pentru o oprire nouă */
  day?: string;
  /** null = oprire nouă */
  waypoint: Waypoint | null;
  onSaved?: (waypoint: Waypoint) => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: valuesOf(waypoint, day) });
  const { errors } = form.formState;

  useEffect(() => {
    if (open) form.reset(valuesOf(waypoint, day));
  }, [open, waypoint, day, form]);

  const save = useMutation({
    mutationFn: (v: Values) => {
      const data: WaypointInput = {
        title: v.title,
        type: v.type,
        startTime: v.startTime,
        endTime: v.endTime || null,
        address: v.address || null,
        city: v.city || null,
        countryCode: v.countryCode || null,
        bookingCode: v.bookingCode || null,
        // locul de pe hartă se schimbă doar din hartă
        latitude: waypoint?.latitude ?? null,
        longitude: waypoint?.longitude ?? null,
      };
      return waypoint ? api.waypoints.update(waypoint.id, data) : api.waypoints.create(tripId, data);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: keys.waypoints(tripId) });
      queryClient.invalidateQueries({ queryKey: keys.routes(tripId) });
      toast.success(waypoint ? "Oprirea a fost salvată." : `„${saved.title}” a fost adăugată.`);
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
        <DialogHeader title={waypoint ? "Editează oprirea" : "Oprire nouă"} />
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <Field label="Nume" htmlFor="w-title" error={errors.title?.message}>
              <Input id="w-title" placeholder="Colosseum" autoFocus aria-invalid={!!errors.title} {...form.register("title")} />
            </Field>
            <Field label="Tip" htmlFor="w-type">
              <NativeSelect id="w-type" {...form.register("type")}>
                {WAYPOINT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {WAYPOINT_TYPE[t].label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Începe" htmlFor="w-start" error={errors.startTime?.message}>
              <Input id="w-start" type="datetime-local" aria-invalid={!!errors.startTime} {...form.register("startTime")} />
            </Field>
            <Field label="Se termină (opțional)" htmlFor="w-end" error={errors.endTime?.message}>
              <Input id="w-end" type="datetime-local" aria-invalid={!!errors.endTime} {...form.register("endTime")} />
            </Field>
          </div>
          <Field label="Adresă" htmlFor="w-address" error={errors.address?.message}>
            <Input id="w-address" placeholder="Piazza del Colosseo 1" aria-invalid={!!errors.address} {...form.register("address")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_90px_1fr]">
            <Field label="Oraș" htmlFor="w-city" error={errors.city?.message}>
              <Input id="w-city" placeholder="Roma" aria-invalid={!!errors.city} {...form.register("city")} />
            </Field>
            <Field label="Țara" htmlFor="w-cc" error={errors.countryCode?.message}>
              <Input
                id="w-cc"
                placeholder="IT"
                maxLength={2}
                className="font-mono uppercase"
                aria-invalid={!!errors.countryCode}
                {...form.register("countryCode")}
              />
            </Field>
            <Field label="Cod rezervare" htmlFor="w-code" error={errors.bookingCode?.message}>
              <Input id="w-code" placeholder="X7K2PQ" className="font-mono" aria-invalid={!!errors.bookingCode} {...form.register("bookingCode")} />
            </Field>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Renunță</Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {waypoint ? "Salvează" : "Adaugă oprirea"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
