"use client";

import { useActionState } from "react";

import { enregistrerProfil, supprimerCompte } from "@/lib/actions/profil";
import type { Utilisateur } from "@/lib/auth/utilisateur";

import { ChampEtablissement } from "./champ-etablissement";
import { Alerte, BoutonEnvoi, Champ } from "./formulaire";

const CHAMPS = [
  { name: "prenom", libelle: "Prénom", autoComplete: "given-name" },
  { name: "nom", libelle: "Nom", autoComplete: "family-name" },
  { name: "etablissement", libelle: "Établissement", autoComplete: "organization" },
  { name: "filiere", libelle: "Filière", autoComplete: "off" },
  { name: "ville", libelle: "Ville", autoComplete: "address-level2" },
] as const;

export function FormulaireProfil({ profil }: { profil: Pick<Utilisateur, (typeof CHAMPS)[number]["name"]> }) {
  const [etat, action] = useActionState(enregistrerProfil, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {etat.succes && <Alerte type="succes">{etat.succes}</Alerte>}
      {etat.message && <Alerte>{etat.message}</Alerte>}
      <div className="grid gap-5 sm:grid-cols-2">
        {CHAMPS.map(({ name, ...champ }) => {
          const props = { name, defaultValue: etat.valeurs?.[name] ?? profil[name] ?? "", erreur: etat.erreurs?.[name] };
          if (name !== "etablissement") return <Champ key={name} {...champ} {...props} />;
          return (
            // La clé remplace le sigle saisi par le nom officiel, une fois enregistré.
            <div key={props.defaultValue} className="sm:col-span-2">
              <ChampEtablissement {...props} />
            </div>
          );
        })}
      </div>
      <BoutonEnvoi className="sm:w-fit sm:px-6">Enregistrer</BoutonEnvoi>
    </form>
  );
}

export function SuppressionCompte() {
  const [etat, action] = useActionState(supprimerCompte, {});
  return (
    <details className="group">
      <summary className="w-fit cursor-pointer font-semibold text-destructive underline-offset-4 hover:underline">
        Supprimer mon compte
      </summary>
      <form action={action} className="mt-4 flex max-w-md flex-col gap-4" noValidate>
        <p className="text-sm text-muted-foreground">
          Ton profil et tes favoris seront effacés définitivement. Tes téléchargements passés restent comptés, sans aucun lien
          avec toi.
        </p>
        {etat.message && <Alerte>{etat.message}</Alerte>}
        <Champ
          libelle="Écris SUPPRIMER pour confirmer"
          name="confirmation"
          autoComplete="off"
          erreur={etat.erreurs?.confirmation}
        />
        <BoutonEnvoi variant="destructive">Supprimer définitivement</BoutonEnvoi>
      </form>
    </details>
  );
}
