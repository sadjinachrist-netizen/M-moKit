import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { Etagere } from "@/components/memokit/etagere";
import { Vide } from "@/components/memokit/etiquettes";
import { Alerte } from "@/components/memokit/formulaire";
import { ListeTelechargements } from "@/components/memokit/liste-telechargements";
import { buttonVariants } from "@/components/ui/button";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireThemesPublies } from "@/lib/queries/catalogue";
import { choisirFavoris, lireIdsFavoris, lireTelechargements } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { messageRefus } from "@/lib/telechargement/regles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tableau de bord" };

const lien = "rounded-sm font-semibold underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-3 focus-visible:ring-ring/50";
const QUATRE = "sm:grid-cols-3 xl:grid-cols-4 sm:max-xl:[&>:nth-child(4)]:hidden";
const accueil = "max-w-3xl text-3xl leading-[1.08] font-bold sm:text-[42px]";

async function Refus({ searchParams }: Pick<PageProps<"/tableau-de-bord">, "searchParams">) {
  const refus = messageRefus((await searchParams).telechargement);
  return refus && <div className="mb-5"><Alerte>{refus}</Alerte></div>;
}

async function Bonjour() {
  const { prenom } = await utilisateurCourant();
  return <h1 className={accueil}>{prenom ? `Bonjour ${prenom}, quel` : "Bonjour, quel"} mémoire vas-tu écrire&nbsp;?</h1>;
}

async function CompleterProfil() {
  const { prenom, etablissement } = await utilisateurCourant();
  if (prenom && etablissement) return null;
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-voile px-5 py-5 sm:px-7">
      <div>
        <h2 className="text-xl font-bold">Complète ton profil</h2>
        <p className="text-muted-foreground">Ton établissement et ta filière nous aident à choisir les prochains sujets.</p>
      </div>
      <Link href="/profil" className={cn(buttonVariants(), "h-11 px-5 text-base font-semibold")}>
        Compléter mon profil
      </Link>
    </section>
  );
}

function Rubrique({ titre, action, children }: { titre: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={titre} className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-2xl font-bold">{titre}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** L'étagère, puis les rubriques : la lecture des thèmes sert aux trois. */
async function MonEspace() {
  const id = await idCourant();
  const supabase = await createClient();
  const [themes, favoris, telechargements] = await Promise.all([
    lireThemesPublies(supabase),
    lireIdsFavoris(supabase, id),
    lireTelechargements(supabase, id, 50),
    utilisateurCourant(),
  ]);
  const mesFavoris = choisirFavoris(themes, favoris);
  return (
    <>
      <div className="pleine-largeur bg-champ">
        <p className="max-w-[46ch] pt-2.5 text-lg">{themes.length} sujets t’attendent sur l’étagère. Prends-en un pour l’ouvrir.</p>
        <Etagere themes={themes} />
      </div>
      <div className="flex flex-col gap-12 pt-10">
        <CompleterProfil />
        <Rubrique
          titre="Nouveaux sujets"
          action={
            <Link href="/catalogue" className={lien}>
              Voir les {themes.length} sujets
            </Link>
          }
        >
          <GrilleThemes themes={themes.slice(0, 4)} favoris={favoris} className={QUATRE} />
        </Rubrique>
        <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[1.25fr_1fr]">
          <Rubrique
            titre="Tes derniers documents"
            action={
              telechargements.length > 0 && (
                <Link href="/telechargements" className={lien}>
                  Tout voir
                </Link>
              )
            }
          >
            {telechargements.length > 0 ? (
              <ListeTelechargements telechargements={telechargements.slice(0, 4)} avecSujet />
            ) : (
              <Vide>Les documents que tu télécharges apparaîtront ici.</Vide>
            )}
          </Rubrique>
          <Rubrique
            titre="Tes favoris"
            action={
              mesFavoris.length > 0 && (
                <Link href="/favoris" className={lien}>
                  Tout voir
                </Link>
              )
            }
          >
            {mesFavoris.length > 0 ? (
              <GrilleThemes themes={mesFavoris.slice(0, 2)} favoris={favoris} className="max-w-120 sm:grid-cols-2" />
            ) : (
              <Vide>Touche le cœur d’un sujet pour le retrouver ici.</Vide>
            )}
          </Rubrique>
        </div>
      </div>
    </>
  );
}

export default function TableauDeBord({ searchParams }: PageProps<"/tableau-de-bord">) {
  return (
    <>
      <div className="pleine-largeur -mt-7 bg-champ pt-7 sm:-mt-9 sm:pt-10">
        <Suspense>
          <Refus searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<h1 className={accueil}>Bonjour, quel mémoire vas-tu écrire&nbsp;?</h1>}>
          <Bonjour />
        </Suspense>
      </div>
      <Suspense
        fallback={
          <>
            <div aria-hidden="true" className="pleine-largeur h-95 border-b-16 border-planche bg-champ" />
            <GrilleAttente nombre={4} className={cn(QUATRE, "pt-24")} />
          </>
        }
      >
        <MonEspace />
      </Suspense>
    </>
  );
}
