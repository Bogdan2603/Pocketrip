"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";

/** Linkul din e-mail: /confirmare?token=… Codul e de unică folosință, deci cerem un click. */
export function ConfirmCard() {
  const token = useSearchParams().get("token") ?? "";
  const { user } = useSession();
  const queryClient = useQueryClient();
  const verify = useMutation({
    mutationFn: () => api.account.verifyEmail(token),
    // profilul din sesiune primește emailVerifiedAt
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });

  if (verify.isSuccess) {
    return (
      <>
        <h1 className="text-2xl">E-mail confirmat</h1>
        <p className="mt-2 text-sheet-muted">Mulțumim, adresa ta e verificată.</p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href={user ? "/calatorii" : "/autentificare"}>{user ? "La călătorii" : "Intră în cont"}</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl">Confirmă e-mailul</h1>
      <p className="mt-2 text-sheet-muted">
        {token ? "Apasă butonul și gata." : "Linkul nu are cod. Deschide-l din nou din e-mail sau cere altul din Contul meu."}
      </p>
      {verify.error && (
        <p role="alert" className="mt-4 rounded-lg bg-bad/10 p-3 text-[15px] text-[#9b2a22]">
          {errorMessage(verify.error)}. Poți cere un link nou din Contul meu, la Securitate.
        </p>
      )}
      <Button size="lg" className="mt-6 w-full" disabled={!token || verify.isPending} onClick={() => verify.mutate()}>
        {verify.isPending ? <Loader2 className="animate-spin" /> : <MailCheck />} Confirmă adresa
      </Button>
    </>
  );
}
