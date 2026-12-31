"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { useId } from "react";

import { correspond, ETABLISSEMENTS } from "@/lib/etablissements";
import { cn } from "@/lib/utils";

import { Etiquette, liaisons, saisieLongue } from "./formulaire";

type Groupe = (typeof ETABLISSEMENTS)[number];

/** Propose les écoles du Togo pendant la saisie, et accepte aussi un nom absent de la liste. */
export function ChampEtablissement({ name, defaultValue, erreur }: { name: string; defaultValue: string; erreur?: string }) {
  const id = useId();
  const aide = "Choisis dans la liste. Ton école n’y est pas ? Écris son nom.";
  return (
    <Etiquette {...{ id, erreur, aide }} libelle="Établissement">
      <Autocomplete.Root items={ETABLISSEMENTS} name={name} defaultValue={defaultValue} filter={correspond} openOnInputClick>
        <Autocomplete.Input
          {...liaisons(id, { erreur, aide })}
          autoComplete="off"
          placeholder="Nom ou sigle : UL, IAI, ESGIS..."
          className={cn(saisieLongue, "h-12 px-3.5 placeholder:text-muted-foreground dark:bg-input/30")}
        />
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={6} className="z-40 outline-none">
            <Autocomplete.Popup className="w-(--anchor-width) overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
              <Autocomplete.Empty>
                <p className="px-3.5 py-3 text-[15px]">Cette école n’est pas dans la liste. Écris son nom en entier : il sera gardé.</p>
              </Autocomplete.Empty>
              <Autocomplete.List className="max-h-[min(19rem,var(--available-height))] scroll-pt-9 overflow-y-auto overscroll-contain outline-none">
                {(groupe: Groupe) => (
                  <Autocomplete.Group key={groupe.label} items={groupe.items} className="pb-1.5">
                    <Autocomplete.GroupLabel className="sticky top-0 bg-popover px-3.5 pt-2.5 pb-1.5 text-sm text-muted-foreground">
                      {groupe.label}
                    </Autocomplete.GroupLabel>
                    <Autocomplete.Collection>
                      {(nom: string) => (
                        <Autocomplete.Item
                          key={nom}
                          value={nom}
                          className="mx-1.5 flex min-h-11 cursor-pointer items-center rounded-lg px-2 py-1.5 leading-snug outline-none select-none data-highlighted:bg-secondary"
                        >
                          {nom}
                        </Autocomplete.Item>
                      )}
                    </Autocomplete.Collection>
                  </Autocomplete.Group>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Etiquette>
  );
}
