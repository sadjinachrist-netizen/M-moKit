"use client";

import { ChevronLeft, Menu } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { changerPreference, lirePreference } from "@/lib/preferences";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";

const rond =
  "flex size-11 shrink-0 items-center justify-center rounded-[10px] text-encre-clair outline-none hover:bg-voile focus-visible:ring-3 focus-visible:ring-ring/50";

const basculerMenu = () => changerPreference("menu", lirePreference("menu") === "plie" ? "ouvert" : "plie");

/** Menu à gauche et barre du haut. Sous 1024 px, le menu devient un tiroir. */
export function Coquille({ accueil, menu, bas, haut, children }: Record<"menu" | "bas" | "haut" | "children", ReactNode> & { accueil: string }) {
  const [ouvert, setOuvert] = useState(false);
  const tiroir = useRef<HTMLElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    tiroir.current?.querySelector("a")?.focus();
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOuvert(false);
      requestAnimationFrame(() => bouton.current?.focus());
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  return (
    <div className="flex flex-1">
      {ouvert && <div aria-hidden="true" onClick={() => setOuvert(false)} className="fixed inset-0 z-20 bg-black/60 lg:hidden" />}
      <aside
        id="menu"
        ref={tiroir}
        aria-label="Menu"
        onClick={(e) => (e.target as Element).closest("a") && setOuvert(false)}
        className={cn(
          "flex w-69 shrink-0 flex-col gap-1 overflow-y-auto border-r bg-background px-3.5 pt-4.5 pb-4 court:pt-3 court:pb-3 transition-[transform,visibility,width] duration-200",
          "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-30",
          !ouvert && "max-lg:invisible max-lg:-translate-x-full",
          "lg:sticky lg:top-0 lg:h-dvh lg:w-67 plie:w-18",
        )}
      >
        <div className="mb-3.5 court:mb-2 flex items-center justify-between pl-2 plie:justify-center plie:pl-0">
          <Logo href={accueil} className="plie:hidden" />
          <button type="button" onClick={basculerMenu} aria-label="Réduire ou agrandir le menu" className={cn(rond, "max-lg:hidden plie:rotate-180")}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
        </div>
        {menu}
        <div className="mt-auto flex flex-col gap-1 border-t pt-3.5">{bas}</div>
      </aside>
      <div inert={ouvert} className="flex min-w-0 flex-1 flex-col">
        <header className="marge-page sticky top-0 z-10 flex h-16 items-center gap-2 border-b bg-background sm:h-18 sm:gap-3.5">
          <button
            ref={bouton}
            type="button"
            onClick={() => setOuvert(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={ouvert}
            aria-controls="menu"
            className={cn(rond, "-ml-2.5 lg:hidden")}
          >
            <Menu aria-hidden="true" className="size-5.5" />
          </button>
          {haut}
        </header>
        <main className="marge-page flex-1 pt-7 pb-14 sm:pt-9">{children}</main>
      </div>
    </div>
  );
}
