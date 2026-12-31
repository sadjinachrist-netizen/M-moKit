import { Download } from "lucide-react";
import Link from "next/link";

import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { compterTelechargementsDuJour } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { quotaDuJour } from "@/lib/telechargement/regles";

/** Droite de la barre du haut : téléchargements du jour, qui ouvrent leur page, et profil. */
export async function Quota() {
  const id = await idCourant();
  const nb = await compterTelechargementsDuJour(await createClient(), id);
  return (
    <Link
      href="/telechargements"
      title="Mes téléchargements"
      className="flex h-11 items-center gap-2 rounded-[10px] text-sm font-semibold whitespace-nowrap outline-none hover:bg-voile focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3 sm:text-[14.5px]"
    >
      <span className="sr-only">Mes téléchargements : </span>
      <Download aria-hidden="true" className="size-4.5 max-sm:hidden" />
      <span className="sm:hidden">
        {nb}/{quotaDuJour()}
      </span>
      <span className="max-sm:hidden">
        {nb} sur {quotaDuJour()} aujourd’hui
      </span>
    </Link>
  );
}

export async function LienProfil() {
  const { prenom, nom, email } = await utilisateurCourant();
  return (
    <Link
      href="/profil"
      aria-label="Mon profil"
      className="flex items-center gap-2.5 rounded-full p-1 font-semibold whitespace-nowrap outline-none hover:bg-voile focus-visible:ring-3 focus-visible:ring-ring/50 md:pl-3"
    >
      <span className="max-w-48 truncate max-md:hidden">{`${prenom} ${nom}`.trim() || email}</span>
      <span aria-hidden="true" className="flex size-10.5 items-center justify-center rounded-full bg-encre font-heading text-[15px] text-background uppercase">
        {`${prenom.charAt(0)}${nom.charAt(0)}` || email.charAt(0)}
      </span>
    </Link>
  );
}

export const ProfilAttente = () => <span aria-hidden="true" className="m-1 size-10.5 rounded-full bg-voile" />;
