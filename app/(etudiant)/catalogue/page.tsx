import type { Metadata } from "next";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { Vide } from "@/components/memokit/etiquettes";
import { FiltresCatalogue } from "@/components/memokit/filtres-catalogue";
import { Pagination } from "@/components/memokit/pagination";
import { TitrePage } from "@/components/memokit/titre-page";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { adresseCatalogue, lireFiltres } from "@/lib/catalogue/filtres";
import { pluriel } from "@/lib/catalogue/textes";
import { lireCatalogue, lireDomaines, THEMES_PAR_PAGE } from "@/lib/queries/catalogue";
import { lireIdsFavoris } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catalogue" };

type Parametres = Pick<PageProps<"/catalogue">, "searchParams">;

async function chercher(searchParams: Parametres["searchParams"]) {
  const filtres = lireFiltres(await searchParams);
  const id = await idCourant();
  const supabase = await createClient();
  const [catalogue, favoris] = await Promise.all([lireCatalogue(supabase, filtres), lireIdsFavoris(supabase, id), utilisateurCourant()]);
  return { filtres, favoris, ...catalogue };
}

async function Resultats({ recherche }: { recherche: ReturnType<typeof chercher> }) {
  const { filtres, favoris, themes, total, page } = await recherche;
  return (
    <section aria-label="Résultats" className="flex flex-col gap-5">
      <p role="status" className="text-muted-foreground">
        {pluriel(total, "sujet")}
      </p>
      {themes.length > 0 ? (
        <GrilleThemes themes={themes} favoris={favoris} />
      ) : (
        <Vide titre="Aucun sujet trouvé">Essaie avec moins de mots, ou retire un filtre.</Vide>
      )}
      <Pagination lien={(n) => adresseCatalogue({ ...filtres, page: n })} page={page} nbPages={Math.ceil(total / THEMES_PAR_PAGE)} />
    </section>
  );
}

async function Catalogue({ searchParams }: Parametres) {
  await idCourant();
  // Lancée avant d'attendre les domaines ; une erreur éventuelle est affichée par <Resultats>, qui l'attend.
  const recherche = chercher(searchParams);
  recherche.catch(() => {});
  const domaines = await lireDomaines(await createClient());
  return (
    <FiltresCatalogue domaines={domaines}>
      <Suspense fallback={<GrilleAttente />}>
        <Resultats recherche={recherche} />
      </Suspense>
    </FiltresCatalogue>
  );
}

export default function PageCatalogue({ searchParams }: PageProps<"/catalogue">) {
  return (
    <Suspense
      fallback={
        <>
          <TitrePage titre="Tous les sujets" />
          <GrilleAttente />
        </>
      }
    >
      <Catalogue searchParams={searchParams} />
    </Suspense>
  );
}
