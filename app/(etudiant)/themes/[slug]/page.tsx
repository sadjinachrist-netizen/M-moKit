import type { Metadata } from "next";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache, Suspense } from "react";

import { Couverture, Feuille } from "@/components/memokit/couverture";
import { libelleNiveau } from "@/components/memokit/etiquettes";
import { BoutonFavori } from "@/components/memokit/favori";
import { Signalement } from "@/components/memokit/signalement";
import { LienTelechargement, RefusTelechargement } from "@/components/memokit/telechargement";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { habillage } from "@/lib/catalogue/couvertures";
import { TYPES_DOCUMENT } from "@/lib/catalogue/documents";
import { adresseCatalogue } from "@/lib/catalogue/filtres";
import { enListe, formaterTaille, pluriel, typographier } from "@/lib/catalogue/textes";
import { lireIdsFavoris } from "@/lib/queries/espace";
import { lireTheme, type Approche, type FicheTheme } from "@/lib/queries/theme";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { messageRefus } from "@/lib/telechargement/regles";
import { cn } from "@/lib/utils";

const FACONS = ["", "Une façon de le traiter", "Deux façons de le traiter", "Trois façons de le traiter"];

/** Une seule lecture par requête, partagée par le titre de l'onglet et la page. */
const theme = cache(async (slug: string) => {
  await idCourant();
  return lireTheme(await createClient(), slug);
});

export async function generateMetadata({ params }: PageProps<"/themes/[slug]">): Promise<Metadata> {
  const fiche = await theme((await params).slug);
  return { title: fiche?.titre ?? "Sujet introuvable" };
}

/** Une vue par étudiant, thème et jour, notée après l'envoi de la page : une panne ici ne gêne pas la lecture. */
async function noterConsultation(utilisateur: string, idTheme: string) {
  const { error } = await createServiceClient().rpc("enregistrer_consultation", { p_utilisateur: utilisateur, p_theme: idTheme });
  if (error) console.error("Consultation non enregistrée :", error.message);
}

function Bloc({ titre, id, className, children }: { titre: string; id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("flex min-w-0 scroll-mt-24 flex-col gap-3", className)}>
      <h2 className="text-2xl font-bold">{titre}</h2>
      {children}
    </section>
  );
}

function Liste({ elements }: { elements: string[] }) {
  return (
    <ul className="flex max-w-[68ch] flex-col gap-2">
      {elements.map((element) => (
        <li
          key={element}
          className="relative pl-7 before:absolute before:top-2 before:left-0.5 before:h-2.25 before:w-3 before:bg-(--teinte) dark:before:bg-(--claire) before:[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]"
        >
          {typographier(element)}
        </li>
      ))}
    </ul>
  );
}

function Facon({ approche, ouverte }: { approche: Approche; ouverte: boolean }) {
  return (
    <details open={ouverte} className="group rounded-2xl bg-voile">
      <summary className="flex min-h-15.5 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <h3 className="text-lg leading-tight font-semibold">{typographier(approche.titre)}</h3>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex max-w-[68ch] flex-col gap-3 px-5 pb-5">
        <p>{typographier(approche.description)}</p>
        <ul aria-label="Technologies" className="flex flex-wrap gap-1.5">
          {approche.technologies.map((nom) => (
            <li key={nom} className="rounded-[7px] bg-background px-2.5 py-0.5 text-[14.5px] font-semibold">
              {nom}
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5">
          <div>
            <dt className="inline font-semibold">Ce que tu livres&nbsp;: </dt>
            <dd className="inline">{typographier(approche.livrables)}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Son atout&nbsp;: </dt>
            <dd className="inline">{typographier(approche.points_forts)}</dd>
          </div>
        </dl>
      </div>
    </details>
  );
}

function Documents({ fiche, refus }: { fiche: FicheTheme; refus: string | null }) {
  const { documents } = fiche;
  return (
    <Bloc titre={documents.length > 1 ? `Les ${documents.length} documents modèles` : "Le document modèle"} id="documents">
      {refus && <RefusTelechargement>{refus}</RefusTelechargement>}
      <ul className="-mt-1 divide-y border-b">
        {documents.map(({ id, titre, type, taille_ko }) => (
          <li key={id} className="flex items-center gap-3.5 py-3.5">
            <Feuille domaine={fiche.domaine_slug} graine={fiche.slug + type} />
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-semibold">{titre}</p>
              <p className="text-sm leading-snug text-muted-foreground">
                {TYPES_DOCUMENT.find((modele) => modele.type === type)?.contenu}
                <br />
                PDF, {formaterTaille(taille_ko)}
              </p>
            </div>
            <LienTelechargement id={id} titre={titre} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Des modèles à adapter à ton projet, pas un mémoire à recopier.</p>
    </Bloc>
  );
}

async function Fiche({ params, searchParams }: PageProps<"/themes/[slug]">) {
  const [{ slug }, { telechargement }, id] = await Promise.all([params, searchParams, idCourant()]);
  const [fiche, favoris] = await Promise.all([theme(slug), lireIdsFavoris(await createClient(), id), utilisateurCourant()]);
  if (!fiche) notFound();
  after(() => noterConsultation(id, fiche.id));

  const prerequis = enListe(fiche.prerequis);
  const plan = enListe(fiche.plan_type);
  const pistes = enListe(fiche.pistes_extension);
  const { fond, clair } = habillage(fiche.domaine_slug);

  return (
    <article style={{ "--teinte": fond, "--claire": clair } as React.CSSProperties}>
      <header className="pleine-largeur -mt-7 grid items-end gap-x-14 bg-(--teinte) text-white sm:-mt-9 md:grid-cols-[1fr_210px] lg:grid-cols-[1fr_250px]">
        <div className="flex flex-col items-start gap-4 pt-3 pb-8 sm:pt-5 sm:pb-11">
          <nav aria-label="Fil d’Ariane">
            <Link
              href={adresseCatalogue({ domaine: [fiche.domaine_slug] })}
              className="flex min-h-11 items-center gap-2 rounded-md font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white"
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
              {fiche.domaine_nom}
            </Link>
          </nav>
          <h1 className="text-3xl leading-[1.08] font-bold sm:text-[42px]">{typographier(fiche.titre)}</h1>
          <p className="max-w-[58ch] text-lg">{typographier(fiche.resume)}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
            <BoutonFavori theme={fiche} favori={favoris.includes(fiche.id)} />
            <p className="font-semibold">
              {libelleNiveau(fiche.niveau)}, {fiche.duree_mois} mois de travail
              {fiche.nb_favoris > 0 && (
                <span className="block font-normal">
                  {pluriel(fiche.nb_favoris, "étudiant")} {fiche.nb_favoris > 1 ? "s’y intéressent" : "s’y intéresse"}
                </span>
              )}
            </p>
          </div>
        </div>
        <div aria-hidden="true" className="-mb-11 max-md:hidden">
          <Couverture theme={fiche} titre="p" className="shadow-[0_0_0_3px_#fff,0_18px_30px_-12px_#0009]" />
        </div>
      </header>

      {/* Sur téléphone, les documents passent en premier et les prérequis à la fin. */}
      <div className="grid gap-x-14 gap-y-10 pt-9 md:pt-18 lg:grid-cols-[minmax(0,1fr)_330px] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-2 lg:row-start-1">
          <Documents fiche={fiche} refus={messageRefus(telechargement)} />
        </div>
        <div className="flex min-w-0 flex-col gap-10 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Bloc titre="Pourquoi ce sujet">
            <p className="max-w-[68ch] whitespace-pre-line">{typographier(fiche.contexte)}</p>
            <p className="mt-2 max-w-[44ch] font-heading text-[21px] leading-[1.3] font-semibold text-(--teinte) dark:text-(--claire) sm:text-[25px]">
              {typographier(fiche.problematique)}
            </p>
          </Bloc>
          <Bloc titre={FACONS[fiche.approches.length] ?? "Plusieurs façons de le traiter"}>
            <div className="flex flex-col gap-3">
              {fiche.approches.map((approche, i) => (
                <Facon key={approche.id} approche={approche} ouverte={i === 0} />
              ))}
            </div>
          </Bloc>
          <Bloc titre="Ce que tu vas faire">
            <Liste elements={enListe(fiche.objectifs)} />
          </Bloc>
          {plan.length > 0 && (
            <Bloc titre="Le plan type">
              <ol className="max-w-[68ch] divide-y border-b">
                {plan.map((partie, i) => (
                  <li key={partie} className="flex gap-3.5 py-2.5">
                    <span aria-hidden="true" className="w-6 shrink-0 font-heading text-lg font-bold text-(--teinte) dark:text-(--claire)">
                      {i + 1}
                    </span>
                    {typographier(partie)}
                  </li>
                ))}
              </ol>
            </Bloc>
          )}
          {pistes.length > 0 && (
            <Bloc titre="Pour aller plus loin">
              <Liste elements={pistes} />
            </Bloc>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-10 lg:col-start-2 lg:row-start-2">
          {prerequis.length > 0 && (
            <Bloc titre="Avant de commencer">
              <Liste elements={prerequis} />
            </Bloc>
          )}
          {fiche.ressources.length > 0 && (
            <Bloc titre="À lire">
              <ul className="flex flex-col gap-2.5">
                {fiche.ressources.map(({ id, titre, url }) => (
                  <li key={id}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-4 hover:decoration-2">
                      {typographier(titre)} <ExternalLink aria-hidden="true" className="inline size-3.5" />
                      <span className="sr-only"> (nouvel onglet)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </Bloc>
          )}
          <div className="flex flex-col gap-3 text-sm text-muted-foreground">
            {fiche.tags.length > 0 && <p>Tags&nbsp;: {fiche.tags.join(" · ")}</p>}
            <Signalement idTheme={fiche.id} />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function PageTheme(props: PageProps<"/themes/[slug]">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="pleine-largeur -mt-7 h-90 animate-pulse bg-secondary sm:-mt-9" />}>
      <Fiche {...props} />
    </Suspense>
  );
}
