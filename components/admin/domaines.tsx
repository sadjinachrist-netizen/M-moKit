"use client";

import { useActionState, useState } from "react";

import { Alerte, BoutonEnvoi, Champ } from "@/components/memokit/formulaire";
import { enregistrerDomaine, supprimerDomaine } from "@/lib/actions/admin";
import { pluriel } from "@/lib/catalogue/textes";
import type { DomaineAdmin } from "@/lib/queries/admin";

import { BoutonConfirme } from "./bouton-confirme";

export function FormulaireDomaine({ domaine, ordre }: { domaine?: DomaineAdmin; ordre?: number }) {
  const [etat, action] = useActionState(enregistrerDomaine.bind(null, domaine?.id ?? null), {});
  const valeur = (cle: "nom" | "description" | "ordre", defaut: string) => etat.valeurs?.[cle] ?? defaut;
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {etat.succes && <Alerte type="succes">{etat.succes}</Alerte>}
      {etat.message && <Alerte>{etat.message}</Alerte>}
      <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
        <Champ libelle="Nom" name="nom" autoComplete="off" defaultValue={valeur("nom", domaine?.nom ?? "")} erreur={etat.erreurs?.nom} />
        <Champ
          libelle="Position"
          name="ordre"
          type="number"
          min={0}
          max={99}
          defaultValue={valeur("ordre", String(domaine?.ordre ?? ordre ?? 0))}
          erreur={etat.erreurs?.ordre}
        />
      </div>
      <Champ
        libelle="Description"
        name="description"
        autoComplete="off"
        defaultValue={valeur("description", domaine?.description ?? "")}
        erreur={etat.erreurs?.description}
      />
      <BoutonEnvoi className="sm:w-fit sm:px-6">{domaine ? "Enregistrer" : "Ajouter le domaine"}</BoutonEnvoi>
    </form>
  );
}

export function LigneDomaine({ domaine }: { domaine: DomaineAdmin }) {
  const [erreur, setErreur] = useState<string>();
  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-[1_1_16rem]">
          <h3 className="font-bold">{domaine.nom}</h3>
          <p className="text-sm text-muted-foreground">
            {pluriel(domaine.nb, "thème")}
            {domaine.description && ` · ${domaine.description}`}
          </p>
        </div>
        {domaine.nb === 0 && (
          <BoutonConfirme
            action={() => supprimerDomaine(domaine.id)}
            question="Supprimer ce domaine ?"
            onErreur={setErreur}
            aria-label={`Supprimer ${domaine.nom}`}
          >
            Supprimer
          </BoutonConfirme>
        )}
      </div>
      {erreur && <Alerte>{erreur}</Alerte>}
      <details>
        <summary aria-label={`Modifier ${domaine.nom}`} className="w-fit cursor-pointer font-semibold text-sarcelle-texte underline-offset-4 hover:underline">
          Modifier
        </summary>
        <div className="pt-4">
          <FormulaireDomaine domaine={domaine} />
        </div>
      </details>
    </li>
  );
}
