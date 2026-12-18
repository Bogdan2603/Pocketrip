import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ResetCard } from "./reset-card";

export const metadata: Metadata = { title: "Resetează parola" };

export default function Page() {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-56" />}>
        <ResetCard />
      </Suspense>
    </AuthShell>
  );
}
