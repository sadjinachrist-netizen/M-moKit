"use client";

import { useSyncExternalStore } from "react";

import { APPARENCES, changerPreference, lirePreference, suivrePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

/** Vide au rendu du serveur, qui ne connaît pas les réglages de l'appareil. */
const usePreference = (cle: "apparence" | "menu") => useSyncExternalStore(suivrePreferences, () => lirePreference(cle), () => "");

/** Le site en miniature : menu, bandeau, étagère. */
function Apercu({ sombre, className }: { sombre: boolean; className?: string }) {
  const c = sombre ? { fond: "#171411", trait: "#4a4339", champ: "#2e2510", planche: "#8f6420" } : { fond: "#fff", trait: "#d9d3ca", champ: "#ffc52e", planche: "#1d1a16" };
  return (
    <svg aria-hidden="true" viewBox="0 0 120 72" preserveAspectRatio="xMinYMid slice" className={cn("block h-full w-full", className)}>
      <path d="M0 0h120v72H0z" fill={c.fond} />
      <path d="M6 9h20v6H6z" fill="#ffc52e" />
      <path d="M6 21h16v3H6zM6 29h18v3H6zM6 37h13v3H6zM40 54h20v12H40zM66 54h20v12H66zM92 54h20v12H92z" fill={c.trait} />
      <path d="M32 0h88v46H32z" fill={c.champ} />
      <path d="M42 18h8v26h-8zM74 20h8v24h-8z" fill="#c93f22" />
      <path d="M52 14h8v30h-8zM94 16h8v28h-8z" fill="#0b7074" />
      <path d="M64 17h8v27h-8zM84 14h8v30h-8z" fill="#2355c4" />
      <path d="M32 43h88v4H32z" fill={c.planche} />
    </svg>
  );
}

export function Preferences() {
  const apparence = usePreference("apparence");
  const menu = usePreference("menu");
  return (
    <div className="flex flex-col gap-8">
      <fieldset>
        <legend className="font-semibold">Apparence</legend>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {APPARENCES.map(({ valeur, libelle }) => (
            <label
              key={valeur}
              className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 max-sm:last:col-span-2 has-checked:border-encre has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <span className="flex h-24 border-b sm:h-28">
                {valeur !== "sombre" && <Apercu sombre={false} className={valeur === "appareil" ? "w-1/2" : undefined} />}
                {valeur !== "clair" && <Apercu sombre className={valeur === "appareil" ? "w-1/2" : undefined} />}
              </span>
              <span className="flex min-h-12 items-center gap-2.5 px-3.5 py-2 leading-tight font-semibold">
                <input
                  type="radio"
                  name="apparence"
                  checked={apparence === valeur}
                  onChange={() => changerPreference("apparence", valeur)}
                  className="size-4.5 shrink-0 accent-encre outline-none"
                />
                {libelle}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-start gap-3 max-lg:hidden">
        <input
          type="checkbox"
          checked={menu === "plie"}
          onChange={(e) => changerPreference("menu", e.target.checked ? "plie" : "ouvert")}
          className="mt-0.5 size-5 shrink-0 accent-encre"
        />
        <span>
          <span className="font-semibold">Menu réduit</span>
          <span className="block text-sm text-muted-foreground">Le menu de gauche ne montre que ses icônes : plus de place pour lire.</span>
        </span>
      </label>
    </div>
  );
}
