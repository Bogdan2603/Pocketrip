import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireSession } from "@/components/require-session";
import { TripScreen } from "./trip-screen";

export const metadata: Metadata = { title: "Călătorie" };

// Id-ul din adresă se știe abia la cerere, deci tot ce îl citește stă în Suspense.
export default function Page() {
  return (
    <Suspense fallback={<div className="sheet h-64 animate-pulse opacity-60" />}>
      <RequireSession>
        <TripScreen />
      </RequireSession>
    </Suspense>
  );
}
