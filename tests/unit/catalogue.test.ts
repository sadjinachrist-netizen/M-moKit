import { describe, expect, it } from "vitest";

import { adresseCatalogue, lireFiltres, requetePleinTexte } from "@/lib/catalogue/filtres";
import { enListe, formaterTaille } from "@/lib/catalogue/textes";

describe("Filtres portés par l'adresse", () => {
  it("ignore les valeurs inconnues ou dangereuses", () => {
    const f = lireFiltres({ q: ` ${"a".repeat(200)}`, domaine: ["reseaux", "a),id.eq.1"], niveau: "expert", duree: ["1-3", "1-3"], tri: "x", page: "-2" });
    expect(f).toEqual({ q: "a".repeat(80), domaine: ["reseaux"], niveau: [], duree: ["1-3"], techno: "", tri: "recents", page: 1 });
  });

  it("fait l'aller-retour entre l'adresse et les filtres", () => {
    const f = lireFiltres({ q: "réseau & co", domaine: ["reseaux", "big-data"], niveau: "avance", tri: "populaires", page: "3" });
    const p = new URL(adresseCatalogue(f), "https://x.tg").searchParams;
    expect(lireFiltres(Object.fromEntries([...p.keys()].map((cle) => [cle, p.getAll(cle)])))).toEqual(f);
    expect(adresseCatalogue(lireFiltres({}))).toBe("/catalogue");
  });

  it("ne laisse passer aucun opérateur de recherche", () => {
    expect(requetePleinTexte("Détection d'œufs | ! (IA):*")).toBe("detection:*&d:*&oeufs:*&ia:*");
    expect(requetePleinTexte(" ?! ")).toBe("");
  });
});

describe("Mise en forme d'une fiche", () => {
  it("découpe les textes en listes", () => {
    expect(enListe("Python ; un téléphone ; Colab.")).toEqual(["Python", "Un téléphone", "Colab"]);
    expect(enListe("Modéliser (montant, tours). Envoyer des rappels.")).toEqual(["Modéliser (montant, tours)", "Envoyer des rappels"]);
    expect(enListe("- Un ; deux\n- Trois")).toEqual(["Un ; deux", "Trois"]);
    expect(enListe(null)).toEqual([]);
  });

  it("affiche les tailles à la française", () => {
    expect([formaterTaille(420), formaterTaille(1100)]).toEqual(["420 Ko", "1,1 Mo"]);
  });
});
