"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { sortPlans } from "@/components/plan-card";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { api, ApiError, errorMessage, fieldErrors } from "@/lib/api";
import { keys, usePricing } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { track } from "@/lib/track";

type Mode = "autentificare" | "cont-nou";

function safeNext(value: string | null) {
  // doar căi interne, ca să nu putem fi trimiși pe alt site
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/calatorii";
}

export function AuthCard() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mod") === "cont-nou" ? "cont-nou" : "autentificare");
  const next = safeNext(params.get("next"));

  return (
    <div className="sheet mx-auto w-full max-w-[460px] p-6 sm:p-8">
      <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="autentificare">
            <LogIn /> Autentificare
          </TabsTrigger>
          <TabsTrigger value="cont-nou">
            <UserPlus /> Cont nou
          </TabsTrigger>
        </TabsList>
        <TabsContent value="autentificare" className="mt-7 outline-none">
          <LoginForm next={next} onSwitch={() => setMode("cont-nou")} />
        </TabsContent>
        <TabsContent value="cont-nou" className="mt-7 outline-none">
          <RegisterForm next={next} onSwitch={() => setMode("autentificare")} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------- Autentificare ---------- */

const loginSchema = z.object({
  email: z.email("Scrie o adresă de e-mail validă."),
  password: z.string().min(1, "Scrie parola."),
});

function LoginForm({ next, onSwitch }: { next: string; onSwitch: () => void }) {
  const { signIn } = useSession();
  const router = useRouter();
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    try {
      // Serverul înregistrează singur evenimentul LOGIN.
      const { token, user } = await api.auth.login(email.trim(), password);
      signIn(token, user);
      toast.success(`Bine ai revenit${user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}!`);
      router.push(next);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // Același mesaj pentru e-mail inexistent și parolă greșită, ca să nu aflăm ce conturi există.
        form.setError("password", { message: "E-mailul sau parola nu se potrivesc." });
        form.setFocus("password");
      } else {
        const fields = Object.entries(fieldErrors(error));
        if (!fields.length) toast.error(errorMessage(error));
        fields.forEach(([name, message]) => form.setError(name as "email", { message }));
      }
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight">Bine ai revenit</h2>
        <p className="mt-1 text-[15px] text-sheet-muted">Intră în cont ca să-ți vezi călătoriile.</p>
      </div>
      <Field label="E-mail" htmlFor="login-email" error={errors.email?.message}>
        <Input id="login-email" type="email" autoComplete="email" placeholder="ana@exemplu.ro" aria-invalid={!!errors.email} {...form.register("email")} />
      </Field>
      <Field label="Parolă" htmlFor="login-password" error={errors.password?.message}>
        <Input id="login-password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
      </Field>
      <Link href="/resetare" className="-mt-1 justify-self-end text-sm font-semibold text-route hover:underline">
        Ai uitat parola?
      </Link>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Intră în cont
      </Button>
      <p className="text-center text-[15px] text-sheet-muted">
        Nu ai cont?{" "}
        <button type="button" onClick={onSwitch} className="squiggle squiggle-sheet cursor-pointer font-semibold text-sheet-ink">
          Creează unul gratuit
        </button>
      </p>
    </form>
  );
}

/* ---------- Cont nou ---------- */

const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Numele are cel puțin 2 caractere.").max(100, "Maximum 100 de caractere."),
  email: z.email("Scrie o adresă de e-mail validă."),
  password: z.string().min(8, "Parola are minimum 8 caractere."),
  preferredLanguage: z.enum(["ro", "en"]),
});

function RegisterForm({ next, onSwitch }: { next: string; onSwitch: () => void }) {
  const { signIn } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pricing = usePricing();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: "", email: "", password: "", preferredLanguage: "ro" as const },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      // Un singur apel: contul, abonamentul Free și tokenul (rolul e mereu USER).
      const { token, user } = await api.auth.register({ ...values, email: values.email.trim() });
      signIn(token, user);
      queryClient.invalidateQueries({ queryKey: keys.subscriptions });
      queryClient.invalidateQueries({ queryKey: keys.users });
      track(user.id, "LOGIN");

      const mailed = await api.account.requestEmailVerification(user.id).then(
        () => true,
        () => false,
      );
      const free = sortPlans(pricing.data ?? []).find((p) => Number(p.price) === 0);
      const start = free ? `Contul e gata, pe planul ${free.name}.` : "Contul e gata!";
      toast.success(mailed ? `${start} Ți-am trimis un e-mail de confirmare.` : start);
      router.push(next);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        form.setError("email", { message: "Există deja un cont cu acest e-mail." });
      } else {
        const fields = Object.entries(fieldErrors(error));
        if (!fields.length) toast.error(errorMessage(error));
        fields.forEach(([name, message]) => form.setError(name as "email", { message }));
      }
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight">Creează cont</h2>
        <p className="mt-1 text-[15px] text-sheet-muted">Gratuit. Pornești pe planul Free, fără card.</p>
      </div>
      <Field label="Nume afișat" htmlFor="reg-name" error={errors.displayName?.message}>
        <Input id="reg-name" autoComplete="name" placeholder="Ana Popescu" aria-invalid={!!errors.displayName} {...form.register("displayName")} />
      </Field>
      <Field label="E-mail" htmlFor="reg-email" error={errors.email?.message}>
        <Input id="reg-email" type="email" autoComplete="email" placeholder="ana@exemplu.ro" aria-invalid={!!errors.email} {...form.register("email")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
        <Field label="Parolă" htmlFor="reg-password" error={errors.password?.message} hint="Minimum 8 caractere.">
          <Input id="reg-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
        </Field>
        <Field label="Limba aplicației" htmlFor="reg-lang">
          <NativeSelect id="reg-lang" {...form.register("preferredLanguage")}>
            <option value="ro">Română</option>
            <option value="en">English</option>
          </NativeSelect>
        </Field>
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1">
        {isSubmitting && <Loader2 className="animate-spin" />}
        Creează contul
      </Button>
      <p className="text-center text-[13px] text-sheet-muted">
        Ai deja cont?{" "}
        <button type="button" onClick={onSwitch} className="cursor-pointer font-semibold text-sheet-ink hover:underline">
          Intră în cont
        </button>
      </p>
    </form>
  );
}
