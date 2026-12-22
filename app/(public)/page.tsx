import Link from "next/link";
import { Code2, Cpu, Database, Layers, Network, ShieldCheck } from "lucide-react";

import { Logo } from "@/components/memokit/logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Données provisoires : elles viendront de la table domaines (lot L2).
const domaines = [
  { nom: "Intelligence artificielle", description: "Apprentissage automatique, vision, traitement du langage.", themes: 6, Icone: Cpu },
  { nom: "Développement d'applications", description: "Applications web et mobiles : le produit livré.", themes: 6, Icone: Code2 },
  { nom: "Cybersécurité", description: "Détection d'intrusion, sensibilisation, audit, cryptographie.", themes: 5, Icone: ShieldCheck },
  { nom: "Réseaux", description: "Conception, supervision, virtualisation, télécoms.", themes: 5, Icone: Network },
  { nom: "Génie logiciel", description: "Méthodes, architecture, tests, qualité, DevOps.", themes: 4, Icone: Layers },
  { nom: "Big Data", description: "Collecte, stockage et analyse de gros volumes.", themes: 4, Icone: Database },
];

export default function Accueil() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-marine">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Logo variante="clair" />
          <nav aria-label="Navigation principale" className="flex flex-wrap items-center gap-6 text-sm font-medium">
            <Link href="#domaines" className="text-slate-200 hover:text-white">
              Domaines
            </Link>
            <Link href="/connexion" className="text-white hover:text-ambre">
              Se connecter
            </Link>
            <Link href="/inscription" className={cn(buttonVariants({ size: "lg" }), "px-4 font-bold")}>
              Créer un compte
            </Link>
          </nav>
        </div>
      </header>

      <section className="bg-marine text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 pb-20 pt-12">
          <Badge className="w-fit bg-ambre/15 text-amber-300">Pour les étudiants de L3 informatique au Togo</Badge>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Trouve ton thème de mémoire et démarre sur de bonnes bases.
          </h1>
          <p className="max-w-2xl text-lg text-slate-300">
            Des thèmes cadrés, plusieurs approches pour chacun et des documents modèles à adapter : cahier des charges,
            analyse, conception.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/inscription" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base font-bold")}>
              Créer mon compte gratuit
            </Link>
            <Link href="#domaines" className="font-semibold text-white hover:text-ambre">
              Voir les domaines →
            </Link>
          </div>
        </div>
      </section>

      <main id="domaines" className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-16">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-extrabold tracking-tight">Six domaines, des thèmes vérifiés</h2>
          <p className="max-w-2xl text-muted-foreground">
            Chaque thème a un domaine principal et des tags secondaires, pour retrouver aussi les sujets à la frontière de
            deux disciplines.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {domaines.map(({ nom, description, themes, Icone }) => (
            <Card key={nom} className="gap-3">
              <CardHeader className="gap-3">
                <span className="flex size-11 items-center justify-center rounded-lg bg-sarcelle-pale text-sarcelle-texte">
                  <Icone aria-hidden="true" className="size-5" />
                </span>
                <CardTitle className="text-lg font-bold">{nom}</CardTitle>
                <CardDescription className="text-sm">{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm font-semibold text-sarcelle-texte">{themes} thèmes</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>

      <footer className="mt-auto bg-marine text-sm text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <span>MémoKit · Lomé, 2026</span>
          <span>Socle technique (lot L1)</span>
        </div>
      </footer>
    </div>
  );
}
