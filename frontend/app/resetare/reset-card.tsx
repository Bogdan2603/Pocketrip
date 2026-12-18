"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { api, errorMessage, fieldErrors } from "@/lib/api";

/** Fără cod cerem e-mailul; cu cod (linkul din e-mail) alegem parola nouă. */
export function ResetCard() {
  const token = useSearchParams().get("token");
  return token ? <NewPassword token={token} /> : <AskForLink />;
}

const emailSchema = z.object({ email: z.email("Scrie o adresă de e-mail validă.") });

function AskForLink() {
  const form = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });
  const { errors } = form.formState;
  const ask = useMutation({ mutationFn: (email: string) => api.account.requestPasswordReset(email.trim()) });

  if (ask.isSuccess) {
    return (
      <>
        <h1 className="text-2xl">Verifică e-mailul</h1>
        <p className="mt-2 text-sheet-muted">
          Dacă există un cont cu adresa <b className="text-sheet-ink">{ask.variables}</b>, ai primit un link valabil o oră.
        </p>
        <Button asChild variant="outline" size="lg" className="mt-6 w-full">
          <Link href="/autentificare">Înapoi la autentificare</Link>
        </Button>
      </>
    );
  }

  return (
    <form onSubmit={form.handleSubmit((v) => ask.mutate(v.email))} noValidate className="grid gap-4">
      <div>
        <h1 className="text-2xl">Ai uitat parola?</h1>
        <p className="mt-1 text-sheet-muted">Îți trimitem un link ca să alegi alta.</p>
      </div>
      <Field label="E-mail" htmlFor="r-email" error={errors.email?.message ?? (ask.error ? errorMessage(ask.error) : undefined)}>
        <Input id="r-email" type="email" autoComplete="email" placeholder="ana@exemplu.ro" aria-invalid={!!errors.email} {...form.register("email")} />
      </Field>
      <Button type="submit" size="lg" disabled={ask.isPending}>
        {ask.isPending && <Loader2 className="animate-spin" />} Trimite linkul
      </Button>
      <Link href="/autentificare" className="justify-self-center text-sm font-semibold text-route hover:underline">
        Înapoi la autentificare
      </Link>
    </form>
  );
}

const passwordSchema = z
  .object({
    password: z.string().min(8, "Parola are minimum 8 caractere."),
    again: z.string(),
  })
  .refine((v) => v.password === v.again, { path: ["again"], message: "Parolele nu sunt la fel." });

function NewPassword({ token }: { token: string }) {
  const form = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { password: "", again: "" } });
  const { errors } = form.formState;
  const reset = useMutation({ mutationFn: (password: string) => api.account.resetPassword(token, password) });

  if (reset.isSuccess) {
    return (
      <>
        <h1 className="text-2xl">Parola a fost schimbată</h1>
        <p className="mt-2 text-sheet-muted">Intră în cont cu parola nouă.</p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/autentificare">Intră în cont</Link>
        </Button>
      </>
    );
  }

  const serverError = reset.error ? (fieldErrors(reset.error).newPassword ?? errorMessage(reset.error)) : undefined;

  return (
    <form onSubmit={form.handleSubmit((v) => reset.mutate(v.password))} noValidate className="grid gap-4">
      <div>
        <h1 className="text-2xl">Alege parola nouă</h1>
        <p className="mt-1 text-sheet-muted">Minimum 8 caractere.</p>
      </div>
      <Field label="Parola nouă" htmlFor="r-pass" error={errors.password?.message}>
        <Input id="r-pass" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
      </Field>
      <Field label="Încă o dată" htmlFor="r-again" error={errors.again?.message}>
        <Input id="r-again" type="password" autoComplete="new-password" aria-invalid={!!errors.again} {...form.register("again")} />
      </Field>
      {serverError && (
        <p role="alert" className="rounded-lg bg-bad/10 p-3 text-[15px] text-[#9b2a22]">
          {serverError}.{" "}
          <Link href="/resetare" className="font-semibold underline">
            Cere un link nou
          </Link>
        </p>
      )}
      <Button type="submit" size="lg" disabled={reset.isPending}>
        {reset.isPending && <Loader2 className="animate-spin" />} Schimbă parola
      </Button>
    </form>
  );
}
