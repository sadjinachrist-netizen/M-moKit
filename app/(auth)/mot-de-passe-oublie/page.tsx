import type { Metadata } from "next";
import { Suspense } from "react";

import { Alerte } from "@/components/memokit/formulaire";
import { FormulaireMotDePasseOublie } from "@/components/memokit/formulaires-compte";
import { TitrePage } from "@/components/memokit/titre-page";

export const metadata: Metadata = { title: "Mot de passe oublié" };

async function Message({ searchParams }: Pick<PageProps<"/mot-de-passe-oublie">, "searchParams">) {
  const { erreur } = await searchParams;
  return erreur ? <Alerte>Ce lien a expiré ou a déjà servi. Demandes-en un nouveau.</Alerte> : null;
}

export default function MotDePasseOublie({ searchParams }: PageProps<"/mot-de-passe-oublie">) {
  return (
    <>
      <TitrePage titre="Mot de passe oublié">Indique ton adresse, nous t’enverrons un lien pour en choisir un nouveau.</TitrePage>
      <FormulaireMotDePasseOublie
        alerte={
          <Suspense>
            <Message searchParams={searchParams} />
          </Suspense>
        }
      />
    </>
  );
}
