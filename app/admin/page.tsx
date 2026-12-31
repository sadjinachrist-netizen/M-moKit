import type { Metadata } from "next";
import { Flag } from "lucide-react";
import Link from "next/link";

import { Graphique } from "@/components/admin/graphique";
import { Onglets } from "@/components/admin/onglets";
import { TitrePage } from "@/components/memokit/titre-page";
import { adminCourant } from "@/lib/auth/utilisateur";
import { pluriel } from "@/lib/catalogue/textes";
import { lireStatistiques, type Mesure } from "@/lib/queries/suivi";
import { comparer, nommerTranche, PERIODES } from "@/lib/statistiques";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Statistiques" };

const MESURES: { cle: Mesure; titre: string }[] = [
  { cle: "inscriptions", titre: "Inscriptions" },
  { cle: "vues", titre: "Fiches vues" },
  { cle: "telechargements", titre: "Téléchargements" },
];
const nombre = (n: number) => n.toLocaleString("fr-FR");

export default async function PageStatistiques({ searchParams }: PageProps<"/admin">) {
  const [{ periode: demandee }] = await Promise.all([searchParams, adminCourant()]);
  const periode = PERIODES.find(({ valeur }) => valeur === demandee) ?? PERIODES[1];
  const { etudiants, signalements_ouverts, avant, serie, themes } = await lireStatistiques(await createClient(), periode, new Date());
  const tranches = serie.map((ligne) => ({ ...ligne, libelle: nommerTranche(ligne.debut, periode.unite) }));
  return (
    <>
      <TitrePage titre="Statistiques">
        {nombre(etudiants)} {etudiants > 1 ? "étudiants inscrits" : "étudiant inscrit"} au total. Les visites des administrateurs ne sont pas comptées.
      </TitrePage>
      {signalements_ouverts > 0 && (
        <Link
          href="/admin/signalements"
          className="mb-4 flex w-fit items-center gap-2.5 rounded-lg bg-soleil-pale px-4 py-3 font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Flag aria-hidden="true" className="size-4.5" />
          {pluriel(signalements_ouverts, "signalement")} à traiter
        </Link>
      )}
      <Onglets
        titre="Choisir la période"
        onglets={PERIODES.map(({ valeur, libelle }) => ({ href: `/admin?periode=${valeur}`, libelle, actif: valeur === periode.valeur }))}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {MESURES.map(({ cle, titre }) => {
          const total = serie.reduce((somme, ligne) => somme + ligne[cle], 0);
          return (
            <section key={cle} aria-label={titre} className="flex min-w-0 flex-col gap-1 rounded-2xl border bg-background p-5">
              <h2 className="font-semibold text-muted-foreground">{titre}</h2>
              <p className="text-3xl font-bold tracking-tight">{nombre(total)}</p>
              <p className="mb-8 text-sm text-muted-foreground">{comparer(total, avant[cle], periode.libelle)}</p>
              <Graphique points={tranches.map((tranche) => ({ libelle: tranche.libelle, valeur: tranche[cle] }))} />
            </section>
          );
        })}
      </div>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer rounded-md py-1 font-semibold underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-3 focus-visible:ring-ring/50">
          Voir les chiffres par {periode.unite}
        </summary>
        <Tableau titre={`Activité par ${periode.unite}`} colonnes={["Date", ...MESURES.map(({ titre }) => titre)]}>
          {tranches.toReversed().map((tranche) => (
            <Ligne key={tranche.debut} valeurs={MESURES.map(({ cle }) => tranche[cle])}>
              {tranche.libelle}
            </Ligne>
          ))}
        </Tableau>
      </details>
      <section aria-labelledby="populaires" className="mt-8">
        <h2 id="populaires" className="text-xl font-bold">
          Thèmes populaires
        </h2>
        {themes.length > 0 ? (
          <Tableau titre="Thèmes les plus téléchargés, puis les plus vus" colonnes={["Thème", "Vues", "Téléch.", "Favoris"]}>
            {themes.map(({ id, titre, domaine, vues, telechargements, favoris }) => (
              <Ligne key={id} valeurs={[vues, telechargements, favoris]}>
                <Link href={`/admin/themes/${id}`} className="rounded-sm font-bold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  {titre}
                </Link>
                <span className="block text-sm text-muted-foreground">{domaine}</span>
              </Ligne>
            ))}
          </Tableau>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-input px-6 py-14 text-center text-muted-foreground">Aucune activité sur cette période.</p>
        )}
      </section>
    </>
  );
}

function Tableau({ titre, colonnes, children }: { titre: string; colonnes: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-2xl border bg-background">
      <table className="w-full text-left">
        <caption className="px-4 pt-3 text-left text-sm text-muted-foreground sm:px-5">{titre}</caption>
        <thead>
          <tr className="border-b text-sm">
            {colonnes.map((colonne, i) => (
              <th key={colonne} scope="col" className={i ? "px-2 py-2.5 text-right last:pr-4 sm:px-5" : "px-4 py-2.5 sm:px-5"}>
                {colonne}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
  );
}

function Ligne({ valeurs, children }: { valeurs: number[]; children: React.ReactNode }) {
  return (
    <tr>
      <th scope="row" className="px-4 py-3 font-normal sm:px-5">
        {children}
      </th>
      {valeurs.map((valeur, i) => (
        <td key={i} className="px-2 py-3 text-right tabular-nums last:pr-4 sm:px-5">
          {nombre(valeur)}
        </td>
      ))}
    </tr>
  );
}
