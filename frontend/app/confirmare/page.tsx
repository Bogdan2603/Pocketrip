import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ConfirmCard } from "./confirm-card";

export const metadata: Metadata = { title: "Confirmă e-mailul" };

export default function Page() {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-40" />}>
        <ConfirmCard />
      </Suspense>
    </AuthShell>
  );
}
