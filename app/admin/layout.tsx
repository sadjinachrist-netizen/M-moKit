import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { NavigationAdmin } from "@/components/admin/navigation";
import { LienProfil, ProfilAttente } from "@/components/memokit/compte";
import { Coquille } from "@/components/memokit/coquille";
import { Parametres } from "@/components/memokit/navigation";
import { ligneMenu, TEXTE_MENU } from "@/components/memokit/style-menu";
import { adminCourant } from "@/lib/auth/utilisateur";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Administration MémoKit" }, robots: { index: false } };

/** Le proxy a déjà filtré la route ; cette vérification fait foi. */
async function Reserve({ children }: { children: React.ReactNode }) {
  await adminCourant();
  return children;
}

export default function MiseEnPageAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <Coquille
      accueil="/tableau-de-bord"
      menu={<NavigationAdmin />}
      bas={
        <>
          <Parametres />
          <Link href="/tableau-de-bord" title="Retour au site" className={ligneMenu()}>
            <ArrowLeft aria-hidden="true" />
            <span className={TEXTE_MENU}>Retour au site</span>
          </Link>
        </>
      }
      haut={
        <>
          <p className="font-heading text-lg font-semibold">Administration</p>
          <div className="ml-auto">
            <Suspense fallback={<ProfilAttente />}>
              <LienProfil />
            </Suspense>
          </div>
        </>
      }
    >
      <div className="mx-auto max-w-6xl">
        <Suspense fallback={<div aria-hidden="true" className="h-[70vh] animate-pulse rounded-2xl bg-voile" />}>
          <Reserve>{children}</Reserve>
        </Suspense>
      </div>
    </Coquille>
  );
}
