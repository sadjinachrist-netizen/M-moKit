"use client";

import { LoaderCircle } from "lucide-react";
import { useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { Resultat } from "@/lib/actions/admin";
import { cn } from "@/lib/utils";

/** Bouton d'une action facile à annuler : il agit au premier clic. */
export function BoutonAction({
  action,
  onFini,
  children,
  className,
  ...props
}: {
  action: () => Promise<Resultat>;
  onFini: (erreur: string | undefined) => void;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  const [enCours, demarrer] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      disabled={enCours}
      className={cn("h-10 bg-background px-3 font-semibold", className)}
      onClick={() => demarrer(async () => onFini((await action()).erreur))}
      {...props}
    >
      {enCours && <LoaderCircle aria-hidden="true" className="animate-spin" />}
      {children}
    </Button>
  );
}
