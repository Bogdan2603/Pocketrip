import { Suspense, type ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { Wallpaper } from "@/components/brand";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Wallpaper opacity={0.04} />
      {/* usePathname se află abia la cerere pe /calatorii/[id] */}
      <Suspense fallback={<div className="h-16 border-b border-line" />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 print:p-0">
        {children}
      </main>
    </>
  );
}
