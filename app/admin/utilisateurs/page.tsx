import type { Metadata } from "next";
import { Search } from "lucide-react";
import Form from "next/form";

import { Onglets } from "@/components/admin/onglets";
import { LigneCompte } from "@/components/admin/utilisateurs";
import { Pagination } from "@/components/memokit/pagination";
import { TitrePage } from "@/components/memokit/titre-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminCourant } from "@/lib/auth/utilisateur";
import { bornerPage, ETATS, lireUtilisateurs, type Etat } from "@/lib/queries/suivi";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Utilisateurs" };

const adresse = (q: string, etat?: string | null, page = 1) => {
  const recherche = new URLSearchParams({ ...(q && { q }), ...(etat && { etat }), ...(page > 1 && { page: String(page) }) }).toString();
  return `/admin/utilisateurs${recherche && `?${recherche}`}`;
};

export default async function PageUtilisateurs({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const [parametres] = await Promise.all([searchParams, adminCourant()]);
  const q = String(parametres.q ?? "").trim().slice(0, 80);
  const etat = ETATS.find(({ valeur }) => valeur === parametres.etat)?.valeur ?? null;
  const supabase = await createClient();

  // Une page au-delà de la dernière revient vide : on relit alors la dernière.
  const demandee = Math.min(100_000, Math.max(1, Math.trunc(Number(parametres.page)) || 1));
  const premiere = await lireUtilisateurs(supabase, q, etat, demandee);
  const nombre = (valeur: Etat) => premiere.etats[valeur] ?? 0;
  const tous = ETATS.reduce((somme, { valeur }) => somme + nombre(valeur), 0);
  const { page, nbPages } = bornerPage(String(demandee), etat ? nombre(etat) : tous);
  const { lignes } = page === demandee ? premiere : await lireUtilisateurs(supabase, q, etat, page);

  const maintenant = new Date();
  return (
    <>
      <TitrePage titre="Utilisateurs">Un compte suspendu est déconnecté et ne peut plus entrer. Ses favoris et son historique sont conservés.</TitrePage>
      <Form key={q} action="/admin/utilisateurs" role="search" className="mb-4 flex gap-2">
        {etat && <input type="hidden" name="etat" value={etat} />}
        <Input type="search" name="q" defaultValue={q} maxLength={80} aria-label="Nom ou e-mail" placeholder="Nom ou e-mail" className="h-11 max-w-md bg-background px-3.5 md:text-base" />
        <Button type="submit" className="h-11 gap-2 px-4 text-base font-bold">
          <Search aria-hidden="true" />
          Chercher
        </Button>
      </Form>
      <Onglets
        titre="Filtrer par état"
        onglets={[
          { href: adresse(q), libelle: "Tous", nb: tous, actif: !etat },
          ...ETATS.map(({ valeur, pluriel }) => ({ href: adresse(q, valeur), libelle: pluriel, nb: nombre(valeur), actif: valeur === etat })),
        ]}
      />
      {lignes.length > 0 ? (
        <ul className="divide-y rounded-2xl border bg-background">
          {lignes.map((compte) => (
            <LigneCompte key={compte.id} compte={compte} maintenant={maintenant} />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-input px-6 py-14 text-center text-muted-foreground">
          {q ? `Aucun compte ne correspond à « ${q} ».` : "Aucun compte ici."}
        </p>
      )}
      <Pagination lien={(n) => adresse(q, etat, n)} page={page} nbPages={nbPages} />
    </>
  );
}
