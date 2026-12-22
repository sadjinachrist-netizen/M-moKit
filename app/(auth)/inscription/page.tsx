import type { Metadata } from "next";

import { FormulaireInscription } from "@/components/memokit/formulaires-compte";
import { TitrePage } from "@/components/memokit/titre-page";

export const metadata: Metadata = { title: "Créer un compte" };

export default function Inscription() {
  return (
    <>
      <TitrePage titre="Créer un compte">C’est gratuit, et ça prend une minute.</TitrePage>
      <FormulaireInscription />
    </>
  );
}
