import type { Metadata } from "next";

import { Logo } from "@/components/memokit/logo";

export const metadata: Metadata = { title: "Conditions et confidentialité" };

const titre = "text-2xl font-bold";

export default function MentionsLegales() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-champ">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <Logo surSoleil />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12 leading-relaxed">
        <div>
          <h1 className="text-3xl leading-[1.08] font-bold sm:text-[40px]">Conditions et confidentialité</h1>
          <p className="mt-2 text-muted-foreground">Version du 22 décembre 2026</p>
        </div>
        <section className="flex flex-col gap-3">
          <h2 className={titre}>Utiliser MémoKit</h2>
          <p>
            MémoKit est un service gratuit, édité par SADJINA Christ à Lomé. Il aide les étudiants de licence en informatique à
            choisir un sujet de mémoire et à démarrer.
          </p>
          <p>
            Les documents proposés sont des modèles à adapter. Tu restes responsable du mémoire que tu rends et du respect des
            règles de ton établissement, notamment sur le plagiat.
          </p>
          <p>Un compte utilisé pour nuire au service ou contourner ses limites peut être suspendu.</p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={titre}>Tes données</h2>
          <p>Nous enregistrons seulement ce qui sert au fonctionnement du site :</p>
          <ul className="flex list-disc flex-col gap-1.5 pl-6">
            <li>ton adresse e-mail, ton prénom et ton nom ;</li>
            <li>si tu les renseignes, ton établissement, ta filière et ta ville ;</li>
            <li>tes favoris, tes téléchargements, les fiches consultées et tes signalements ;</li>
            <li>les essais de connexion, gardés environ 30 jours pour protéger les comptes.</li>
          </ul>
          <p>
            Tes données ne sont ni vendues ni utilisées pour de la publicité. Elles sont hébergées chez Supabase, dans l’Union
            européenne.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={titre}>Tes droits</h2>
          <p>
            Tu peux corriger tes informations ou supprimer ton compte à tout moment depuis la page Profil. Ton profil et tes
            favoris sont alors effacés ; tes téléchargements passés restent comptés de façon anonyme.
          </p>
          <p>
            Pour toute question :{" "}
            <a href="mailto:sadjinachrist@gmail.com" className="font-semibold underline underline-offset-4 hover:decoration-2">
              sadjinachrist@gmail.com
            </a>
          </p>
        </section>
      </main>
    </div>
  );
}
