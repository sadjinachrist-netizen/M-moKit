import Link from "next/link";

import { Couverture, Feuille, Motif } from "@/components/memokit/couverture";
import { Etagere } from "@/components/memokit/etagere";
import { Logo } from "@/components/memokit/logo";
import { buttonVariants } from "@/components/ui/button";
import { habillage } from "@/lib/catalogue/couvertures";
import { TYPES_DOCUMENT } from "@/lib/catalogue/documents";
import { adresseCatalogue } from "@/lib/catalogue/filtres";
import { pluriel } from "@/lib/catalogue/textes";
import { VITRINE } from "@/lib/catalogue/vitrine";
import { cn } from "@/lib/utils";

const DOMAINES = [
  { slug: "intelligence-artificielle", nom: "Intelligence artificielle", contenu: "Vision, langage, apprentissage automatique" },
  { slug: "developpement-applications", nom: "Développement d’applications", contenu: "Applications web et mobiles" },
  { slug: "cybersecurite", nom: "Cybersécurité", contenu: "Détection, audit, sensibilisation, cryptographie" },
  { slug: "reseaux", nom: "Réseaux", contenu: "Conception, supervision, virtualisation" },
  { slug: "genie-logiciel", nom: "Génie logiciel", contenu: "Méthodes, architecture, tests, qualité" },
  { slug: "big-data", nom: "Big Data", contenu: "Collecte, stockage et analyse de gros volumes" },
];
const EXEMPLE = { ...VITRINE.find(({ slug }) => slug.includes("manioc"))!, domaine_nom: DOMAINES[0].nom };

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring";
const titre = "text-3xl leading-[1.08] font-bold sm:text-[40px]";

export default function Accueil() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="marge-page flex min-h-18 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-champ py-3">
        <Logo surSoleil />
        <nav aria-label="Navigation principale" className="flex items-center gap-1 font-semibold sm:gap-3">
          <Link href="/connexion" className={cn("flex h-11 items-center rounded-lg px-3 underline-offset-4 hover:underline", focus)}>
            Se connecter
          </Link>
          <Link href="/inscription" className={cn(buttonVariants(), "h-11 px-4 text-base font-semibold max-sm:hidden")}>
            Créer un compte
          </Link>
        </nav>
      </header>

      <main>
        <section className="marge-page bg-champ pt-8 sm:pt-14">
          <h1 className="max-w-[15ch] text-[40px] leading-[1.02] font-bold sm:text-[64px]">Ton mémoire commence par un bon sujet.</h1>
          <p className="max-w-[52ch] pt-4 text-lg sm:text-xl">
            {VITRINE.length} sujets pensés pour le Togo, chacun avec plusieurs façons de le traiter et des documents modèles à adapter. C’est
            gratuit, pour les étudiants de L3 informatique.
          </p>
          <Link href="/inscription" className={cn(buttonVariants(), "mt-6 h-13 px-6 text-lg font-semibold")}>
            Créer mon compte
          </Link>
          <Etagere themes={VITRINE} />
        </section>

        <section className="marge-page">
          <div className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 py-16 sm:py-24 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]">
            <Couverture theme={EXEMPLE} titre="p" className="mx-auto w-full max-w-60 -rotate-3 md:max-w-none" />
            <div>
              <h2 className={titre}>Ouvre un sujet, tout est dedans</h2>
              <p className="max-w-[60ch] pt-4 text-lg text-muted-foreground">
                Le contexte, la question à résoudre, deux ou trois façons de t’y prendre selon ton niveau et ton matériel, le plan type et les
                prérequis. Et quatre documents complets, en PDF&nbsp;:
              </p>
              <ul className="grid gap-x-8 pt-4 sm:grid-cols-2">
                {TYPES_DOCUMENT.map(({ type, titre, contenu }) => (
                  <li key={type} className="flex items-center gap-3.5 border-b py-3.5">
                    <Feuille domaine={EXEMPLE.domaine_slug} graine={EXEMPLE.slug + type} />
                    <div>
                      <p className="leading-snug font-semibold">{titre}</p>
                      <p className="text-sm text-muted-foreground">{contenu}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="domaines" className="marge-page">
          <div className="mx-auto max-w-6xl pb-16 sm:pb-24">
            <h2 className={titre}>Six domaines, à toi de choisir</h2>
            <ul className="grid gap-4 pt-8 sm:grid-cols-2 lg:grid-cols-3">
              {DOMAINES.map(({ slug, nom, contenu }) => (
                <li key={slug}>
                  <Link
                    href={adresseCatalogue({ domaine: [slug] })}
                    style={{ backgroundColor: habillage(slug).fond }}
                    className={cn("group flex h-full overflow-hidden rounded-2xl text-white focus-visible:ring-offset-2", focus)}
                  >
                    <Motif domaine={slug} graine={slug} colonnes={2} lignes={4} className="w-20" />
                    <span className="flex flex-col gap-1 px-5 py-5">
                      <span className="font-heading text-xl leading-tight font-semibold underline-offset-4 group-hover:underline">{nom}</span>
                      <span className="text-[15px] leading-snug">{contenu}</span>
                      <span className="mt-auto pt-3 font-semibold">{pluriel(VITRINE.filter((sujet) => sujet.domaine_slug === slug).length, "sujet")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="marge-page bg-nuit text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-6 py-14">
            <div>
              <h2 className={titre}>Une aide, pas un mémoire tout fait</h2>
              <p className="max-w-[56ch] pt-3 text-lg">Les documents te montrent la voie. Le mémoire, c’est toi qui l’écris, et c’est toi qui le défends.</p>
            </div>
            <Link href="/inscription" className={cn("flex h-13 items-center rounded-xl bg-soleil px-6 text-lg font-semibold text-nuit hover:bg-white", focus)}>
              Créer mon compte
            </Link>
          </div>
        </section>
      </main>

      <footer className="marge-page mt-auto bg-nuit text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/20 py-6 text-sm">
          <span>MémoKit, Lomé, 2026</span>
          <Link href="/mentions-legales" className={cn("rounded-sm underline underline-offset-4 hover:decoration-2", focus)}>
            Conditions et confidentialité
          </Link>
        </div>
      </footer>
    </div>
  );
}
