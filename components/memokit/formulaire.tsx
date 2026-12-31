"use client";

import { CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Habillage = { libelle: string; erreur?: string; aide?: string; action?: ReactNode };
type ChampProps = ComponentProps<"input"> & Habillage;

export const saisieLongue =
  "w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export const liaisons = (id: string, { erreur, aide }: Pick<Habillage, "erreur" | "aide">) => ({
  id,
  "aria-invalid": erreur ? true : undefined,
  "aria-describedby": (erreur ?? aide) ? `${id}-note` : undefined,
});

/** Libellé au-dessus, erreur ou aide au-dessous. */
export function Etiquette({ id, libelle, erreur, aide, action, children }: Habillage & { id: string; children: ReactNode }) {
  const note = erreur ?? aide;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={id}>{libelle}</Label>
        {action}
      </div>
      {children}
      {note && (
        <p id={`${id}-note`} className={cn("text-sm", erreur ? "font-medium text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Champ({ libelle, erreur, aide, action, className, children, ...props }: ChampProps) {
  const id = useId();
  return (
    <Etiquette {...{ id, libelle, erreur, aide, action }}>
      <div className="relative">
        <Input {...liaisons(id, { erreur, aide })} className={cn("h-12 bg-background px-3.5 md:text-base", className)} {...props} />
        {children}
      </div>
    </Etiquette>
  );
}

export function ChampTexte({ libelle, erreur, aide, className, ...props }: ComponentProps<"textarea"> & Habillage) {
  const id = useId();
  return (
    <Etiquette {...{ id, libelle, erreur, aide }}>
      <textarea rows={4} {...liaisons(id, { erreur, aide })} className={cn(saisieLongue, "py-2.5", className)} {...props} />
    </Etiquette>
  );
}

export function ChampListe({ libelle, erreur, aide, className, ...props }: ComponentProps<"select"> & Habillage) {
  const id = useId();
  return (
    <Etiquette {...{ id, libelle, erreur, aide }}>
      <select {...liaisons(id, { erreur, aide })} className={cn(saisieLongue, "h-12", className)} {...props} />
    </Etiquette>
  );
}

export function ChampMotDePasse(props: Omit<ChampProps, "type" | "children">) {
  const [visible, setVisible] = useState(false);
  const Icone = visible ? EyeOff : Eye;
  return (
    <Champ {...props} type={visible ? "text" : "password"} className="pr-12">
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icone aria-hidden="true" className="size-5" />
      </button>
    </Champ>
  );
}

export function BoutonEnvoi({ children, className, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={cn("h-12 w-full text-base font-bold", className)} {...props}>
      {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
      {children}
    </Button>
  );
}

export function Alerte({ type = "erreur", children }: { type?: "erreur" | "succes"; children: ReactNode }) {
  const erreur = type === "erreur";
  const Icone = erreur ? CircleAlert : CircleCheck;
  return (
    <div
      role={erreur ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-lg p-3.5 text-sm font-medium",
        erreur ? "bg-laterite-pale text-laterite-texte" : "bg-foret-pale text-foret-texte",
      )}
    >
      <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col items-start gap-1">{children}</div>
    </div>
  );
}
