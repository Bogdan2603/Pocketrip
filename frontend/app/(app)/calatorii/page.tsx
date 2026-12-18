import type { Metadata } from "next";
import { RequireSession } from "@/components/require-session";
import { TripsScreen } from "./trips-screen";

export const metadata: Metadata = { title: "Călătorii" };

export default function Page() {
  return (
    <RequireSession>
      <TripsScreen />
    </RequireSession>
  );
}
