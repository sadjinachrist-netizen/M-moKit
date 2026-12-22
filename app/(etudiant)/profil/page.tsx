import type { Metadata } from "next";
import { Suspense } from "react";

import { FormulaireProfil, SuppressionCompte } from "@/components/memokit/formulaires-profil";
import { TitrePage } from "@/components/memokit/titre-page";
import { utilisateurCourant } from "@/lib/auth/utilisateur";

export const metadata: Metadata = { title: "Mon profil" };

async function Profil() {
  const { email, role, prenom, nom, etablissement, filiere, ville } = await utilisateurCourant();
  return (
    <>
      <section className="flex flex-col gap-6 rounded-xl border bg-white p-6">
        <div>
          <h2 className="text-lg font-bold">Mes informations</h2>
          <p className="text-muted-foreground">Connecté avec {email}</p>
        </div>
        <FormulaireProfil profil={{ prenom, nom, etablissement, filiere, ville }} />
      </section>
      {role !== "admin" && (
        <section className="rounded-xl border bg-white p-6">
          <SuppressionCompte />
        </section>
      )}
    </>
  );
}

export default function PageProfil() {
  return (
    <div className="max-w-3xl">
      <TitrePage titre="Mon profil" />
      <div className="flex flex-col gap-5">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border bg-white" />}>
          <Profil />
        </Suspense>
      </div>
    </div>
  );
}
