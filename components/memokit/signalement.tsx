"use client";

import { useActionState } from "react";

import { signaler } from "@/lib/actions/espace";
import { MOTIFS } from "@/lib/validation/espace";

import { Alerte, BoutonEnvoi, ChampListe, ChampTexte } from "./formulaire";

/** CU-13 : formulaire replié sous la fiche. */
export function Signalement({ idTheme }: { idTheme: string }) {
  const [etat, action] = useActionState(signaler.bind(null, idTheme), {});
  if (etat.succes) return <Alerte type="succes">{etat.succes}</Alerte>;
  return (
    <details>
      <summary className="mx-auto w-fit cursor-pointer rounded-md py-2 text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
        Signaler une erreur sur cette fiche
      </summary>
      <form action={action} className="mt-2 flex flex-col gap-4 rounded-xl border bg-white p-5" noValidate>
        {etat.message && <Alerte>{etat.message}</Alerte>}
        {/* La clé recrée la liste après un envoi refusé : sinon React la remet sur le premier motif. */}
        <ChampListe key={etat.valeurs?.motif} libelle="Motif" name="motif" defaultValue={etat.valeurs?.motif ?? MOTIFS[0].valeur}>
          {MOTIFS.map(({ valeur, libelle }) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </ChampListe>
        <ChampTexte
          libelle="Que se passe-t-il ?"
          name="message"
          maxLength={1000}
          defaultValue={etat.valeurs?.message ?? ""}
          erreur={etat.erreurs?.message}
        />
        <BoutonEnvoi>Envoyer</BoutonEnvoi>
      </form>
    </details>
  );
}
