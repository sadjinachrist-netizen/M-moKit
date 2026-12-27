import type { Metadata } from "next";
import { ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache, Suspense } from "react";

import { libelleNiveau, PuceDomaine, Repere, Technologie } from "@/components/memokit/etiquettes";
import { BoutonFavori } from "@/components/memokit/favori";
import { Signalement } from "@/components/memokit/signalement";
import { LienTelechargement, RefusTelechargement } from "@/components/memokit/telechargement";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { adresseCatalogue } from "@/lib/catalogue/filtres";
import { enListe, formaterTaille, pluriel } from "@/lib/catalogue/textes";
import { lireIdsFavoris } from "@/lib/queries/espace";
import { lireTheme, type Approche, type FicheTheme, type TypeDocument } from "@/lib/queries/theme";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { messageRefus } from "@/lib/telechargement/regles";
import { cn } from "@/lib/utils";

const CONTENU_DOCUMENT: Record<TypeDocument, string> = {
  cahier_des_charges: "Contexte, besoins, contraintes",
  cahier_analyse: "Cas d’utilisation, classes, séquences",
  cahier_conception: "Architecture, données, choix techniques",
  document_strategique: "Note de cadrage, faisabilité, planning",
};
const EN_LETTRES = ["", "Une approche possible", "Deux approches possibles", "Trois approches possibles"];

/** Une seule lecture par requête, partagée par le titre de l'onglet et la page. */
const theme = cache(async (slug: string) => {
  await utilisateurCourant();
  return lireTheme(await createClient(), slug);
});

export async function generateMetadata({ params }: PageProps<"/themes/[slug]">): Promise<Metadata> {
  const fiche = await theme((await params).slug);
  return { title: fiche?.titre ?? "Thème introuvable" };
}

/** Une vue par étudiant, thème et jour, notée après l'envoi de la page : une panne ici ne gêne pas la lecture. */
async function noterConsultation(utilisateur: string, idTheme: string) {
  const { error } = await createServiceClient().rpc("enregistrer_consultation", { p_utilisateur: utilisateur, p_theme: idTheme });
  if (error) console.error("Consultation non enregistrée :", error.message);
}

function Bloc({ titre, id, className, children }: { titre: string; id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("flex scroll-mt-20 flex-col gap-3 rounded-xl border bg-white p-5 sm:p-7", className)}>
      <h2 className="text-xl font-bold">{titre}</h2>
      {children}
    </section>
  );
}

function Liste({ elements, numerotee }: { elements: string[]; numerotee?: boolean }) {
  const Balise = numerotee ? "ol" : "ul";
  return (
    <Balise className={cn("flex flex-col gap-1.5 pl-5 text-slate-700", numerotee ? "list-decimal" : "list-disc")}>
      {elements.map((element) => (
        <li key={element}>{element}</li>
      ))}
    </Balise>
  );
}

function CarteApproche({ approche, lettre }: { approche: Approche; lettre: string }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border bg-white p-5">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-marine font-extrabold text-ambre">
          {lettre}
        </span>
        <h3 className="leading-tight font-bold">{approche.titre}</h3>
      </div>
      <p className="text-sm text-slate-700">{approche.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {approche.technologies.map((nom) => (
          <Technologie key={nom}>{nom}</Technologie>
        ))}
      </div>
      <dl className="mt-auto flex flex-col gap-1.5 border-t pt-3 text-sm text-slate-700">
        <div>
          <dt className="inline font-bold text-foreground">Livrables : </dt>
          <dd className="inline">{approche.livrables}</dd>
        </div>
        <div>
          <dt className="inline font-bold text-foreground">Point fort : </dt>
          <dd className="inline">{approche.points_forts}</dd>
        </div>
      </dl>
    </article>
  );
}

function Documents({ documents, refus }: Pick<FicheTheme, "documents"> & { refus: string | null }) {
  return (
    <Bloc titre="Documents modèles" id="documents">
      {refus && <RefusTelechargement>{refus}</RefusTelechargement>}
      <ul className="divide-y border-y">
        {documents.map(({ id, titre, type, taille_ko }) => (
          <li key={id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ambre-pale text-[#8a5a00]">
              <FileText aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-[1_1_12rem]">
              <p className="font-semibold">{titre}</p>
              <p className="text-sm text-muted-foreground">
                {CONTENU_DOCUMENT[type]} · PDF, {formaterTaille(taille_ko)}
              </p>
            </div>
            <LienTelechargement id={id} titre={titre} />
          </li>
        ))}
      </ul>
      <p className="rounded-lg bg-ambre-pale px-3.5 py-3 text-sm text-[#5b4300]">
        Ces documents sont des modèles à adapter, pas un mémoire à recopier.
      </p>
    </Bloc>
  );
}

async function Fiche({ params, searchParams }: PageProps<"/themes/[slug]">) {
  const [{ slug }, { telechargement }, utilisateur] = await Promise.all([params, searchParams, utilisateurCourant()]);
  const [fiche, favoris] = await Promise.all([theme(slug), lireIdsFavoris(await createClient(), utilisateur.id)]);
  if (!fiche) notFound();
  const favori = favoris.includes(fiche.id);
  after(() => noterConsultation(utilisateur.id, fiche.id));

  const prerequis = enListe(fiche.prerequis);
  const plan = enListe(fiche.plan_type);
  const pistes = enListe(fiche.pistes_extension);
  const ancres = [
    { href: "#presentation", libelle: "Présentation" },
    { href: "#approches", libelle: "Approches" },
    { href: "#documents", libelle: "Documents" },
  ];

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-3.5">
        <nav aria-label="Fil d’Ariane" className="text-sm text-muted-foreground">
          <Link href="/catalogue" className="font-medium text-sarcelle-texte underline-offset-4 hover:underline">
            Catalogue
          </Link>
          <span aria-hidden="true"> › </span>
          <Link
            href={adresseCatalogue({ domaine: [fiche.domaine_slug] })}
            className="font-medium text-sarcelle-texte underline-offset-4 hover:underline"
          >
            {fiche.domaine_nom}
          </Link>
        </nav>
        <h1 className="max-w-4xl text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl">{fiche.titre}</h1>
        <p className="max-w-3xl text-muted-foreground sm:text-lg">{fiche.resume}</p>
        <div className="flex flex-wrap items-center gap-2">
          <PuceDomaine nom={fiche.domaine_nom} slug={fiche.domaine_slug} />
          <Repere className="bg-white">{libelleNiveau(fiche.niveau)}</Repere>
          <Repere className="bg-white">{fiche.duree_mois} mois</Repere>
          {fiche.tags.length > 0 && <span className="text-sm text-muted-foreground">Tags : {fiche.tags.join(" · ")}</span>}
        </div>
        <BoutonFavori theme={fiche} favori={favori} className="lg:hidden" />
      </header>

      <nav
        aria-label="Sections de la fiche"
        className="sticky top-0 z-10 -mx-6 grid grid-cols-3 border-b bg-white text-center text-sm font-semibold lg:hidden"
      >
        {ancres.map(({ href, libelle }) => (
          <a key={href} href={href} className="py-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
            {libelle}
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <Bloc titre="Contexte et problématique" id="presentation">
            <p className="whitespace-pre-line text-slate-700">{fiche.contexte}</p>
            <p className="rounded-lg bg-fond px-4 py-3.5 font-semibold">{fiche.problematique}</p>
          </Bloc>

          <Bloc titre="Objectifs">
            <Liste numerotee elements={enListe(fiche.objectifs)} />
          </Bloc>

          <section id="approches" className="flex scroll-mt-20 flex-col gap-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-xl font-bold">{EN_LETTRES[fiche.approches.length] ?? "Approches possibles"}</h2>
              <p className="text-sm text-muted-foreground">Choisis selon tes compétences et ton matériel.</p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3.5">
              {fiche.approches.map((approche, i) => (
                <CarteApproche key={approche.id} approche={approche} lettre={"ABC".charAt(i)} />
              ))}
            </div>
          </section>

          {plan.length > 0 && (
            <Bloc titre="Plan type du mémoire">
              <Liste numerotee elements={plan} />
            </Bloc>
          )}
          {pistes.length > 0 && (
            <Bloc titre="Pour aller plus loin">
              <Liste elements={pistes} />
            </Bloc>
          )}
          <Documents documents={fiche.documents} refus={messageRefus(telechargement)} />
        </div>

        <aside className="flex flex-col gap-4 lg:w-80 lg:shrink-0">
          <div className="flex flex-col gap-3 rounded-xl border bg-white p-5">
            <BoutonFavori theme={fiche} favori={favori} className="hidden lg:block" />
            <a
              href="#documents"
              className="hidden h-12 items-center justify-center rounded-lg bg-ambre font-bold text-marine outline-none hover:bg-ambre/85 focus-visible:ring-3 focus-visible:ring-ring/50 lg:flex"
            >
              Voir {fiche.documents.length > 1 ? `les ${fiche.documents.length} documents` : "le document"}
            </a>
            <p className="text-center text-sm text-muted-foreground">
              {fiche.nb_favoris > 0 ? (
                <>
                  <strong className="text-foreground">{pluriel(fiche.nb_favoris, "étudiant")}</strong>{" "}
                  {fiche.nb_favoris > 1 ? "s’intéressent" : "s’intéresse"} à ce thème
                </>
              ) : (
                "Aucun étudiant ne suit encore ce thème"
              )}
            </p>
          </div>
          {prerequis.length > 0 && (
            <Bloc titre="Prérequis" className="text-[15px] sm:p-5 [&>h2]:text-base">
              <Liste elements={prerequis} />
            </Bloc>
          )}
          {fiche.ressources.length > 0 && (
            <Bloc titre="Ressources" className="text-[15px] sm:p-5 [&>h2]:text-base">
              <ul className="flex flex-col gap-2.5">
                {fiche.ressources.map(({ id, titre, url }) => (
                  <li key={id}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-sarcelle-texte underline-offset-4 hover:underline"
                    >
                      {titre} <ExternalLink aria-hidden="true" className="inline size-3.5" />
                      <span className="sr-only"> (nouvel onglet)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </Bloc>
          )}
          <Signalement idTheme={fiche.id} />
        </aside>
      </div>
    </article>
  );
}

export default function PageTheme(props: PageProps<"/themes/[slug]">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[70vh] animate-pulse rounded-xl border bg-white" />}>
      <Fiche {...props} />
    </Suspense>
  );
}
