import type { Metadata } from "next";

import { FormulaireNouveauMotDePasse } from "@/components/memokit/formulaires-compte";
import { TitrePage } from "@/components/memokit/titre-page";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function NouveauMotDePasse() {
  return (
    <>
      <TitrePage titre="Nouveau mot de passe">Tes autres appareils seront déconnectés.</TitrePage>
      <FormulaireNouveauMotDePasse />
    </>
  );
}
