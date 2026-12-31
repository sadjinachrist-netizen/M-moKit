import type { Metadata } from "next";

import { FormulaireDomaine, LigneDomaine } from "@/components/admin/domaines";
import { TitrePage } from "@/components/memokit/titre-page";
import { adminCourant } from "@/lib/auth/utilisateur";
import { lireDomainesAdmin } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Domaines" };

export default async function PageDomaines() {
  await adminCourant();
  const domaines = await lireDomainesAdmin(await createClient());
  return (
    <>
      <TitrePage titre="Domaines">Ils classent le catalogue. Un domaine qui contient des thèmes ne peut pas être supprimé.</TitrePage>
      <div className="flex flex-col gap-6">
        <ul className="divide-y rounded-2xl border bg-background">
          {domaines.map((domaine) => (
            <LigneDomaine key={domaine.id} domaine={domaine} />
          ))}
        </ul>
        <section aria-labelledby="nouveau" className="flex flex-col gap-4 rounded-2xl border bg-background p-5">
          <h2 id="nouveau" className="text-lg font-bold">
            Nouveau domaine
          </h2>
          <FormulaireDomaine key={domaines.length} ordre={Math.max(0, ...domaines.map((d) => d.ordre)) + 1} />
        </section>
      </div>
    </>
  );
}
