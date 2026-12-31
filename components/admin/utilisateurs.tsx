"use client";

import { useState } from "react";

import { Alerte } from "@/components/memokit/formulaire";
import { changerStatutCompte } from "@/lib/actions/admin";
import { jourDansPhrase, pluriel } from "@/lib/catalogue/textes";
import { ETATS, type Compte, type Etat } from "@/lib/queries/suivi";

import { BoutonAction } from "./bouton-action";
import { BoutonConfirme } from "./bouton-confirme";
import { Puce, type Ton } from "./puce-statut";

const TONS: Record<Etat, Ton> = { actif: "positif", non_verifie: "neutre", suspendu: "negatif" };

export function LigneCompte({ compte, maintenant }: { compte: Compte; maintenant: Date }) {
  const [erreur, setErreur] = useState<string>();
  const { id, prenom, nom, email, role, etat, etablissement, filiere, ville, cree_le, nb_telechargements } = compte;
  const nomComplet = `${prenom} ${nom}`.trim();
  const parcours = [etablissement, filiere, ville].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-[1_1_18rem]">
          <h2 className="font-bold">{nomComplet || "Nom non renseigné"}</h2>
          <p className="text-sm break-all">{email}</p>
          <p className="text-sm text-muted-foreground">
            {parcours && `${parcours} · `}
            Inscrit {jourDansPhrase(cree_le, maintenant)} · {pluriel(nb_telechargements, "téléchargement")}
          </p>
        </div>
        {role === "admin" && <Puce ton="neutre">Administrateur</Puce>}
        <Puce ton={TONS[etat]}>{ETATS.find(({ valeur }) => valeur === etat)!.libelle}</Puce>
        {role === "etudiant" &&
          (etat === "suspendu" ? (
            <BoutonAction action={() => changerStatutCompte(id, "actif")} onFini={setErreur} aria-label={`Réactiver ${email}`}>
              Réactiver
            </BoutonAction>
          ) : (
            <BoutonConfirme
              action={() => changerStatutCompte(id, "suspendu")}
              question="Suspendre ce compte ?"
              confirmer="Suspendre"
              onErreur={setErreur}
              aria-label={`Suspendre ${email}`}
            >
              Suspendre
            </BoutonConfirme>
          ))}
      </div>
      {erreur && <Alerte>{erreur}</Alerte>}
    </li>
  );
}
