"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";

import { Etiquette } from "@/components/memokit/formulaire";

/** Saisie de mots en étiquettes : Entrée ou virgule ajoute, la croix retire. */
export function ListeMots({
  libelle,
  mots,
  onChange,
  suggestions = [],
  minuscules,
  erreur,
  placeholder,
}: {
  libelle: string;
  mots: string[];
  onChange: (mots: string[]) => void;
  suggestions?: string[];
  minuscules?: boolean;
  erreur?: string;
  placeholder?: string;
}) {
  const id = useId();
  const [texte, setTexte] = useState("");

  function ajouter(brut: string) {
    const nouveaux = brut
      .split(",")
      .map((mot) => (minuscules ? mot.toLowerCase() : mot).trim())
      .filter(Boolean);
    setTexte("");
    const connus = new Set(mots.map((mot) => mot.toLowerCase()));
    const ajouts = nouveaux.filter((mot) => !connus.has(mot.toLowerCase()) && connus.add(mot.toLowerCase()));
    if (ajouts.length) onChange([...mots, ...ajouts]);
  }

  return (
    <Etiquette id={id} libelle={libelle} erreur={erreur} aide="Sépare par une virgule ou la touche Entrée.">
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-white px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        {mots.map((mot) => (
          <span key={mot} className="flex items-center rounded-md bg-sarcelle-pale pl-2.5 text-sm font-semibold text-sarcelle-texte">
            {mot}
            <button
              type="button"
              aria-label={`Retirer ${mot}`}
              onClick={() => onChange(mots.filter((m) => m !== mot))}
              className="flex size-8 items-center justify-center rounded-md outline-none hover:text-marine focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={texte}
          list={suggestions.length ? `${id}-suggestions` : undefined}
          maxLength={200}
          placeholder={placeholder}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => (e.target.value.includes(",") ? ajouter(e.target.value) : setTexte(e.target.value))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            ajouter(texte);
          }}
          onBlur={() => ajouter(texte)}
          className="h-9 min-w-36 flex-1 bg-transparent px-1.5 text-base outline-none"
        />
        <datalist id={`${id}-suggestions`}>
          {suggestions.map((mot) => (
            <option key={mot} value={mot} />
          ))}
        </datalist>
      </div>
    </Etiquette>
  );
}
