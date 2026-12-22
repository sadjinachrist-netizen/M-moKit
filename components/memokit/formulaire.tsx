"use client";

import { CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ChampProps = ComponentProps<"input"> & { libelle: string; erreur?: string; aide?: string; action?: ReactNode };

export function Champ({ libelle, erreur, aide, action, className, children, ...props }: ChampProps) {
  const id = useId();
  const note = erreur ?? aide;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={id}>{libelle}</Label>
        {action}
      </div>
      <div className="relative">
        <Input
          id={id}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn("h-12 bg-white px-3.5 md:text-base", className)}
          {...props}
        />
        {children}
      </div>
      {note && (
        <p id={`${id}-note`} className={cn("text-sm", erreur ? "font-medium text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      )}
    </div>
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
        erreur ? "bg-brique-pale text-[#8e3520]" : "bg-sarcelle-pale text-[#0b5a5a]",
      )}
    >
      <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col items-start gap-1">{children}</div>
    </div>
  );
}
