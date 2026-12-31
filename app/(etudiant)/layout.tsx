import { LogOut, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LienProfil, ProfilAttente, Quota } from "@/components/memokit/compte";
import { Coquille } from "@/components/memokit/coquille";
import { DomainesAttente, LiensDomaines, Navigation, Parametres } from "@/components/memokit/navigation";
import { Recherche } from "@/components/memokit/recherche";
import { ligneMenu, TEXTE_MENU } from "@/components/memokit/style-menu";
import { seDeconnecter } from "@/lib/actions/compte";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireDomaines } from "@/lib/queries/catalogue";
import { createClient } from "@/lib/supabase/server";

async function Domaines() {
  await idCourant();
  return <LiensDomaines domaines={await lireDomaines(await createClient())} />;
}

async function LienAdministration() {
  const { role } = await utilisateurCourant();
  if (role !== "admin") return null;
  return (
    <Link href="/admin" title="Administration" className={ligneMenu()}>
      <SlidersHorizontal aria-hidden="true" />
      <span className={TEXTE_MENU}>Administration</span>
    </Link>
  );
}

export default function MiseEnPageEtudiant({ children }: LayoutProps<"/">) {
  return (
    <Coquille
      accueil="/tableau-de-bord"
      menu={
        <Navigation
          domaines={
            <Suspense fallback={<DomainesAttente />}>
              <Domaines />
            </Suspense>
          }
        />
      }
      bas={
        <>
          <Suspense>
            <LienAdministration />
          </Suspense>
          <Parametres />
          <form action={seDeconnecter}>
            <button type="submit" title="Se déconnecter" className={ligneMenu()}>
              <LogOut aria-hidden="true" />
              <span className={TEXTE_MENU}>Se déconnecter</span>
            </button>
          </form>
        </>
      }
      haut={
        <>
          <Recherche />
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Suspense fallback={<ProfilAttente />}>
              <Quota />
              <LienProfil />
            </Suspense>
          </div>
        </>
      }
    >
      {children}
    </Coquille>
  );
}
