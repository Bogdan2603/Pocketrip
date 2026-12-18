import type { ReactNode } from "react";
import { Logo, ThemeToggle, Wallpaper } from "@/components/brand";

/** Rama paginilor scurte deschise din e-mail: confirmare și resetare. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Wallpaper opacity={0.05} />
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-6 sm:px-6">
        <Logo />
        <ThemeToggle />
      </div>
      <main className="grid flex-1 place-items-center px-4 py-10">
        <div className="sheet w-full max-w-[460px] p-6 sm:p-8">{children}</div>
      </main>
    </>
  );
}
