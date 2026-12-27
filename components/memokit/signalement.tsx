"use client";

import { useActionState, useId } from "react";

import { Label } from "@/components/ui/label";
import { signaler } from "@/lib/actions/espace";
import { cn } from "@/lib/utils";
import { MOTIFS } from "@/lib/validation/espace";

import { Alerte, BoutonEnvoi } from "./formulaire";

const saisie =
  "w-full rounded-lg border border-input bg-white px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

/** CU-13 : formulaire replié sous la fiche. */
export function Signalement({ idTheme }: { idTheme: string }) {
  const [etat, action] = useActionState(signaler.bind(null, idTheme), {});
  const id = useId();
  if (etat.succes) return <Alerte type="succes">{etat.succes}</Alerte>;
  return (
    <details>
      <summary className="mx-auto w-fit cursor-pointer rounded-md py-2 text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
        Signaler une erreur sur cette fiche
      </summary>
      <form action={action} className="mt-2 flex flex-col gap-4 rounded-xl border bg-white p-5" noValidate>
        {etat.message && <Alerte>{etat.message}</Alerte>}
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-motif`}>Motif</Label>
          {/* La clé recrée la liste après un envoi refusé : sinon React la remet sur le premier motif. */}
          <select
            key={etat.valeurs?.motif}
            id={`${id}-motif`}
            name="motif"
            defaultValue={etat.valeurs?.motif ?? MOTIFS[0].valeur}
            className={cn(saisie, "h-12")}
          >
            {MOTIFS.map(({ valeur, libelle }) => (
              <option key={valeur} value={valeur}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-message`}>Que se passe-t-il ?</Label>
          <textarea
            id={`${id}-message`}
            name="message"
            rows={4}
            maxLength={1000}
            defaultValue={etat.valeurs?.message ?? ""}
            aria-invalid={etat.erreurs?.message ? true : undefined}
            aria-describedby={etat.erreurs?.message ? `${id}-erreur` : undefined}
            className={cn(saisie, "py-2.5")}
          />
          {etat.erreurs?.message && (
            <p id={`${id}-erreur`} className="text-sm font-medium text-destructive">
              {etat.erreurs.message}
            </p>
          )}
        </div>
        <BoutonEnvoi>Envoyer</BoutonEnvoi>
      </form>
    </details>
  );
}
