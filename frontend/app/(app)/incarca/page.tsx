import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireSession } from "@/components/require-session";
import { GenerateScreen } from "./generate-screen";

export const metadata: Metadata = { title: "Încarcă documente" };

export default function Page() {
  return (
    <RequireSession>
      <Suspense fallback={<div className="sheet h-96 animate-pulse opacity-60" />}>
        <GenerateScreen />
      </Suspense>
    </RequireSession>
  );
}
