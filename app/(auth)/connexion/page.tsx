import type { Metadata } from "next";
import { Suspense } from "react";

import { Alerte } from "@/components/memokit/formulaire";
import { FormulaireConnexion } from "@/components/memokit/formulaires-compte";
import { TitrePage } from "@/components/memokit/titre-page";

export const metadata: Metadata = { title: "Connexion" };

const ERREURS: Record<string, string> = {
  suspendu: "Ce compte est suspendu. Contacte l'équipe MémoKit.",
  google: "La connexion avec Google n'a pas abouti. Réessaie.",
  refus: "Connexion avec Google annulée.",
  lien: "Ce lien a expiré ou a déjà servi. Si tu viens de confirmer ton adresse, connecte-toi simplement.",
};

type Parametres = Pick<PageProps<"/connexion">, "searchParams">;

async function Message({ searchParams }: Parametres) {
  const { erreur, info } = await searchParams;
  const message = typeof erreur === "string" ? ERREURS[erreur] : undefined;
  if (message) return <Alerte>{message}</Alerte>;
  return info === "supprime" ? <Alerte type="succes">Ton compte a été supprimé.</Alerte> : null;
}

async function ChampSuite({ searchParams }: Parametres) {
  const { suite } = await searchParams;
  return typeof suite === "string" ? <input type="hidden" name="suite" value={suite} /> : null;
}

export default function Connexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <>
      <TitrePage titre="Connexion">Connecte-toi pour retrouver tes thèmes et tes favoris.</TitrePage>
      {/* Seuls le message et la page de retour attendent l'adresse : le formulaire, lui, n'est jamais remplacé. */}
      <FormulaireConnexion
        alerte={
          <Suspense>
            <Message searchParams={searchParams} />
          </Suspense>
        }
        champSuite={
          <Suspense>
            <ChampSuite searchParams={searchParams} />
          </Suspense>
        }
      />
    </>
  );
}
