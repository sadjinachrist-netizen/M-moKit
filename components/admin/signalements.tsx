"use client";

import Link from "next/link";
import { useState } from "react";

import { Alerte } from "@/components/memokit/formulaire";
import { classerSignalement } from "@/lib/actions/admin";
import { jourDansPhrase } from "@/lib/catalogue/textes";
import type { Classement, LigneSignalement } from "@/lib/queries/suivi";
import { MOTIFS } from "@/lib/validation/espace";

import { BoutonAction } from "./bouton-action";

const FAIT: Record<Classement, string> = {
  ouvert: "Signalement rouvert.",
  traite: "Signalement marqué comme traité.",
  rejete: "Signalement rejeté.",
};

/** Un signalement classé quitte la liste : le message reste au-dessus pour le confirmer. */
export function ListeSignalements({ signalements, maintenant }: { signalements: LigneSignalement[]; maintenant: Date }) {
  const [retour, setRetour] = useState<{ erreur?: string; succes?: string }>({});
  const bouton = (id: string, vers: Classement, libelle: string, titre: string) => (
    <BoutonAction
      action={() => classerSignalement(id, vers)}
      onFini={(erreur) => setRetour(erreur ? { erreur } : { succes: FAIT[vers] })}
      aria-label={`${libelle} : ${titre}`}
    >
      {libelle}
    </BoutonAction>
  );
  return (
    <div className="flex flex-col gap-4">
      {retour.erreur && <Alerte>{retour.erreur}</Alerte>}
      {retour.succes && <Alerte type="succes">{retour.succes}</Alerte>}
      {signalements.length > 0 ? (
        <ul className="divide-y rounded-xl border bg-white">
          {signalements.map(({ id, motif, message, statut, cree_le, traite_le, theme, utilisateur }) => (
            <li key={id} className="flex flex-col gap-3 px-5 py-4">
              <div>
                <h2 className="font-bold">{MOTIFS.find(({ valeur }) => valeur === motif)!.libelle}</h2>
                <Link
                  href={`/admin/themes/${theme.id}`}
                  className="rounded-sm font-semibold text-sarcelle-texte underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {theme.titre}
                </Link>
              </div>
              {message && <p className="max-w-prose break-words whitespace-pre-line">{message}</p>}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <p className="text-sm text-muted-foreground">
                  Envoyé {jourDansPhrase(cree_le, maintenant)} par{" "}
                  {utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}`.trim() || "un étudiant sans nom" : "un compte supprimé"}
                  {traite_le && ` · classé ${jourDansPhrase(traite_le, maintenant)}`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {statut === "ouvert" ? (
                    <>
                      {bouton(id, "traite", "Marquer comme traité", theme.titre)}
                      {bouton(id, "rejete", "Rejeter", theme.titre)}
                    </>
                  ) : (
                    bouton(id, "ouvert", "Rouvrir", theme.titre)
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-input px-6 py-14 text-center text-muted-foreground">Aucun signalement ici.</p>
      )}
    </div>
  );
}
