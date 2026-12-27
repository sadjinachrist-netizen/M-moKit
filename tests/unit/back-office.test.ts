import { describe, expect, it } from "vitest";

import { refusPdf, TAILLE_MAX } from "@/lib/catalogue/documents";
import { enAdresse } from "@/lib/catalogue/textes";
import { conditionsPublication, FICHE_VIDE, schemaTheme } from "@/lib/validation/theme";

const octets = (texte: string) => new TextEncoder().encode(texte);

describe("Règles du back-office", () => {
  it("n'accepte que de vrais PDF de 5 Mo au plus (T-09, RG-10)", () => {
    expect(refusPdf(TAILLE_MAX, octets("%PDF-1.7"))).toBeNull();
    expect(refusPdf(TAILLE_MAX + 1, octets("%PDF-1.7"))).toContain("5 Mo");
    expect(refusPdf(1000, octets("PK\u0003\u0004.docx"))).toContain("pas un PDF");
    expect(refusPdf(0, octets(""))).toContain("pas un PDF");
  });

  it("accepte un brouillon presque vide, et range les erreurs par champ", () => {
    const brouillon = { ...FICHE_VIDE, titre: "Un titre de thème", domaine_id: "3" };
    expect(schemaTheme.parse(brouillon)).toMatchObject({ domaine_id: 3, niveau: null, duree_mois: null });
    const rate = schemaTheme.safeParse({
      ...brouillon,
      domaine_id: "",
      ressources: [{ titre: "Piège", url: "javascript:alert(1)", type: "article" }, { titre: "Ancien", url: "http://exemple.tg", type: "article" }],
    });
    expect(rate.error?.issues.map(({ path }) => path.join("."))).toEqual(["domaine_id", "ressources.0.url", "ressources.1.url"]);
  });

  it("n'annonce « prêt » qu'une fiche complète (RG-05)", () => {
    const approche = { titre: "A", description: "", technologies: [], livrables: "", points_forts: "" };
    const complete = {
      ...FICHE_VIDE, titre: "T", domaine_id: "1", niveau: "debutant", duree_mois: "3", resume: "R", contexte: "C", problematique: "P", objectifs: "O",
      approches: [approche, approche],
    };
    const pret = (fiche: typeof complete, nb: number) => conditionsPublication(fiche, nb).every(({ ok }) => ok);
    expect(pret(complete, 1)).toBe(true);
    expect(pret(complete, 0)).toBe(false);
    expect(pret({ ...complete, contexte: "  " }, 1)).toBe(false);
    expect(pret({ ...complete, approches: [approche] }, 1)).toBe(false);
  });

  it("fabrique une adresse valide", () => {
    expect(enAdresse("  Génie logiciel & Œuvres (été)  ")).toBe("genie-logiciel-oeuvres-ete");
  });
});
