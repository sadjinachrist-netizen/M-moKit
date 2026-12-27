"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { Resultat } from "@/lib/actions/admin";
import { cn } from "@/lib/utils";

/** Bouton d'une action difficile à annuler : le premier clic demande confirmation, le second agit. */
export function BoutonConfirme({
  action,
  question,
  confirmer = "Supprimer",
  onErreur,
  children,
  className,
  ...props
}: {
  action: () => Promise<Resultat>;
  question: string;
  confirmer?: string;
  onErreur: (erreur: string | undefined) => void;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  const [demande, setDemande] = useState(false);
  const [enCours, demarrer] = useTransition();

  if (!demande) {
    return (
      <Button type="button" variant="ghost" className={cn("h-10 px-3 text-destructive", className)} onClick={() => setDemande(true)} {...props}>
        {children}
      </Button>
    );
  }
  return (
    <span role="group" aria-label={question} className="flex flex-wrap items-center gap-1.5">
      <span className="text-sm font-medium">{question}</span>
      <Button
        type="button"
        variant="destructive"
        autoFocus
        disabled={enCours}
        className="h-10 px-3 font-semibold"
        onClick={() =>
          demarrer(async () => {
            onErreur((await action()).erreur);
            setDemande(false);
          })
        }
      >
        {enCours && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {confirmer}
      </Button>
      <Button type="button" variant="ghost" className="h-10 px-3" disabled={enCours} onClick={() => setDemande(false)}>
        Annuler
      </Button>
    </span>
  );
}
