import type { Metadata } from "next";
import { ChevronRight, KeyRound, UserRound } from "lucide-react";
import Link from "next/link";

import { Preferences } from "@/components/memokit/preferences";
import { TitrePage } from "@/components/memokit/titre-page";

export const metadata: Metadata = { title: "Paramètres" };

const COMPTE = [
  { href: "/profil", titre: "Mes informations", detail: "Nom, établissement, filière, ville", Icone: UserRound },
  { href: "/nouveau-mot-de-passe", titre: "Changer mon mot de passe", detail: "Tes autres appareils seront déconnectés", Icone: KeyRound },
];

export default function PageParametres() {
  return (
    <div className="max-w-3xl">
      <TitrePage titre="Paramètres" />
      <div className="flex flex-col gap-10">
        <section aria-labelledby="preferences">
          <h2 id="preferences" className="text-2xl font-bold">
            Préférences
          </h2>
          <p className="mt-1 mb-5 text-muted-foreground">Ces réglages sont gardés sur cet appareil.</p>
          <Preferences />
        </section>
        <section aria-labelledby="compte">
          <h2 id="compte" className="text-2xl font-bold">
            Compte
          </h2>
          <ul className="mt-2 divide-y border-b">
            {COMPTE.map(({ href, titre, detail, Icone }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3.5 rounded-md py-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  <Icone aria-hidden="true" className="size-5 shrink-0" />
                  <span className="flex-1">
                    <span className="block font-semibold underline-offset-4 group-hover:underline">{titre}</span>
                    <span className="block text-sm text-muted-foreground">{detail}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
