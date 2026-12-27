import type { Metadata } from "next";
import { FileText, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { GrilleThemes } from "@/components/memokit/carte-theme";
import { Alerte } from "@/components/memokit/formulaire";
import { LienTelechargement } from "@/components/memokit/telechargement";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { formaterJour } from "@/lib/catalogue/textes";
import { lireNouveauxThemes } from "@/lib/queries/catalogue";
import { lireCompteurs, lireDerniersTelechargements, lireFavoris, type Telechargement } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { messageRefus, quotaDuJour } from "@/lib/telechargement/regles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tableau de bord" };

const lien = "font-semibold text-sarcelle-texte underline-offset-4 hover:underline";

async function Accueil({ searchParams }: Pick<PageProps<"/tableau-de-bord">, "searchParams">) {
  const [{ telechargement }, { prenom, etablissement }] = await Promise.all([searchParams, utilisateurCourant()]);
  const refus = messageRefus(telechargement);
  return (
    <>
      <TitrePage titre={prenom ? `Bonjour ${prenom}` : "Bonjour"}>Retrouve tes thèmes et tes documents.</TitrePage>
      {refus && (
        <div className="mb-5 last:mb-0">
          <Alerte>{refus}</Alerte>
        </div>
      )}
      {(!prenom || !etablissement) && (
        <section className="flex flex-col items-start gap-4 rounded-xl border bg-white p-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold">Complète ton profil</h2>
            <p className="text-muted-foreground">Ton établissement et ta filière nous aident à choisir les prochains thèmes.</p>
          </div>
          <Link href="/profil" className={cn(buttonVariants(), "h-11 px-5 text-base font-bold")}>
            Compléter mon profil
          </Link>
        </section>
      )}
    </>
  );
}

function Recherche() {
  return (
    <Form action="/catalogue" role="search" className="relative">
      <label htmlFor="recherche" className="sr-only">
        Rechercher un thème
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        id="recherche"
        name="q"
        type="search"
        placeholder="Rechercher un thème, une technologie…"
        className="h-12 w-full rounded-lg border border-input bg-white pr-3.5 pl-11 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </Form>
  );
}

function Compteurs({ favoris, total, aujourdhui }: { favoris: number; total: number; aujourdhui: number }) {
  const quota = quotaDuJour();
  const carte = "flex flex-col gap-1 rounded-xl border bg-white px-5 py-4";
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <div className={carte}>
        <dt className="text-sm font-medium text-muted-foreground">Thèmes en favoris</dt>
        <dd className="mt-auto text-3xl font-extrabold">{favoris}</dd>
      </div>
      <div className={carte}>
        <dt className="text-sm font-medium text-muted-foreground">Téléchargements en tout</dt>
        <dd className="mt-auto text-3xl font-extrabold">{total}</dd>
      </div>
      <div className={cn(carte, "col-span-2 border-marine bg-marine text-white sm:col-span-1")}>
        <dt className="text-sm font-medium text-[#c9d1e0]">Téléchargements aujourd’hui</dt>
        <dd className="mt-auto text-3xl font-extrabold">
          {aujourdhui} <span className="text-base font-medium text-[#c9d1e0]">sur {quota}</span>
        </dd>
        <dd aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#2e3b5e]">
          <div className="h-full rounded-full bg-ambre" style={{ width: `${Math.min(100, (aujourdhui / quota) * 100)}%` }} />
        </dd>
      </div>
    </dl>
  );
}

function Rubrique({ titre, action, children }: { titre: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">{titre}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Vide({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-input px-5 py-8 text-center text-muted-foreground">{children}</p>;
}

function ListeTelechargements({ telechargements }: { telechargements: Telechargement[] }) {
  const maintenant = new Date();
  return (
    <ul className="divide-y rounded-xl border bg-white">
      {telechargements.map(({ id, titre, theme, date }) => (
        <li key={id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 px-4 py-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ambre-pale text-[#8a5a00]">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-[1_1_13rem]">
            <p className="font-semibold">{titre}</p>
            <Link href={`/themes/${theme.slug}`} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
              {theme.titre}
            </Link>
          </div>
          <time dateTime={date} className="text-sm text-muted-foreground">
            {formaterJour(date, maintenant)}
          </time>
          <LienTelechargement discret id={id} titre={titre}>
            Retélécharger
          </LienTelechargement>
        </li>
      ))}
    </ul>
  );
}

async function MonEspace() {
  const { id } = await utilisateurCourant();
  const supabase = await createClient();
  const [favoris, compteurs, telechargements, nouveaux] = await Promise.all([
    lireFavoris(supabase, id),
    lireCompteurs(supabase, id),
    lireDerniersTelechargements(supabase, id, 4),
    lireNouveauxThemes(supabase, 4),
  ]);
  return (
    <>
      <Compteurs favoris={favoris.length} {...compteurs} />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-8">
          <Rubrique
            titre="Mes favoris"
            action={
              favoris.length > 0 && (
                <Link href="/favoris" className={lien}>
                  Tout voir
                </Link>
              )
            }
          >
            {favoris.length > 0 ? (
              <GrilleThemes themes={favoris.slice(0, 2)} favoris={favoris.map((theme) => theme.id)} />
            ) : (
              <Vide>Touche le cœur d’un thème pour le retrouver ici.</Vide>
            )}
          </Rubrique>
          <Rubrique titre="Derniers téléchargements">
            {telechargements.length > 0 ? (
              <ListeTelechargements telechargements={telechargements} />
            ) : (
              <Vide>Les documents que tu télécharges apparaîtront ici.</Vide>
            )}
          </Rubrique>
        </div>
        <aside aria-labelledby="nouveaux" className="flex flex-col rounded-xl border bg-white p-5 lg:w-80 lg:shrink-0">
          <h2 id="nouveaux" className="mb-3 text-lg font-bold">
            Nouveaux thèmes
          </h2>
          <ul>
            {nouveaux.map(({ id, slug, titre, domaine_nom }) => (
              <li key={id} className="border-t">
                <Link
                  href={`/themes/${slug}`}
                  className="group flex flex-col gap-0.5 rounded-md py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="text-sm text-muted-foreground">{domaine_nom}</span>
                  <span className="leading-snug font-semibold group-hover:underline">{titre}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/catalogue" className={cn(buttonVariants({ variant: "secondary" }), "mt-2 h-11 text-base font-semibold")}>
            Explorer le catalogue
          </Link>
        </aside>
      </div>
    </>
  );
}

export default function TableauDeBord({ searchParams }: PageProps<"/tableau-de-bord">) {
  return (
    <div className="flex flex-col gap-7">
      <div>
        <Suspense fallback={<TitrePage titre="Bonjour">Retrouve tes thèmes et tes documents.</TitrePage>}>
          <Accueil searchParams={searchParams} />
        </Suspense>
      </div>
      <Recherche />
      <Suspense fallback={<div aria-hidden="true" className="h-[60vh] animate-pulse rounded-xl border bg-white" />}>
        <MonEspace />
      </Suspense>
    </div>
  );
}
