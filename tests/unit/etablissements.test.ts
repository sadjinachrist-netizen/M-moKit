import { describe, expect, it } from "vitest";

import { correspond, ETABLISSEMENTS, nomOfficiel } from "@/lib/etablissements";
import { schemaProfil } from "@/lib/validation/compte";

const TOUS = ETABLISSEMENTS.flatMap(({ items }) => items);
const chercher = (saisie: string) => TOUS.filter((nom) => correspond(nom, saisie));

describe("établissements", () => {
  it("reprend la liste officielle, sans doublon", () => {
    // 98 privés dans le document, dont ESFP-FIMAC écrit deux fois.
    expect(ETABLISSEMENTS.map(({ items }) => items.length)).toEqual([13, 97]);
    expect(new Set(TOUS.map(nomOfficiel)).size).toBe(110);
  });

  it("trouve par sigle, sans accent ou par morceaux", () => {
    expect(chercher("esgis")).toEqual(["École Supérieure de Gestion, d’Informatique et des Sciences (ESGIS)"]);
    expect(chercher("univ lome")).toEqual(["Université de Lomé (UL)"]);
    expect(chercher("Ecole ponts")).toEqual(["École Supérieure des Ponts et Chaussées (ESPC)"]);
    expect(chercher("Harvard")).toEqual([]);
    expect(chercher("")).toHaveLength(110);
  });

  it("enregistre le nom officiel quand il est reconnu, sinon ce qui est écrit", () => {
    expect(["ul", "universite de lome", "Université de Lomé (UL)"].map(nomOfficiel)).toEqual(Array(3).fill("Université de Lomé (UL)"));
    expect(nomOfficiel("Institut Polytechnique DEFITECH")).toBe("Institut Polytechnique DEFITECH");
    expect(nomOfficiel("...")).toBe("...");
  });

  it("tous les noms passent la validation du profil", () => {
    for (const etablissement of TOUS) {
      expect(schemaProfil.parse({ prenom: "Afi", nom: "Koffi", etablissement, filiere: "", ville: "" }).etablissement).toBe(etablissement);
    }
  });
});
