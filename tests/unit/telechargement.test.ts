import { afterEach, describe, expect, it, vi } from "vitest";

import { formaterJour } from "@/lib/catalogue/textes";
import { debutDuJour, dureeLien, messageRefus, nomFichier, quotaDuJour } from "@/lib/telechargement/regles";

afterEach(() => vi.unstubAllEnvs());

describe("Règles du téléchargement", () => {
  it("garde les valeurs du cahier si le réglage est absent ou invalide", () => {
    for (const valeur of ["", "abc", "0", "-3", "2.5"]) {
      vi.stubEnv("QUOTA_TELECHARGEMENTS_JOUR", valeur);
      vi.stubEnv("DUREE_LIEN_SECONDES", valeur);
      expect([quotaDuJour(), dureeLien()]).toEqual([20, 300]);
    }
    vi.stubEnv("QUOTA_TELECHARGEMENTS_JOUR", "5");
    expect(messageRefus("quota")).toContain("5 téléchargements");
  });

  it("fait commencer la journée à minuit, heure de Lomé", () => {
    expect(debutDuJour(new Date("2026-12-24T23:59:59Z"))).toBe("2026-12-24T00:00:00Z");
  });

  it("nomme le fichier et ignore un code de refus inventé", () => {
    expect(nomFichier("cahier_des_charges", "suivi-tontines")).toBe("cahier-des-charges-suivi-tontines.pdf");
    expect(messageRefus("<script>")).toBeNull();
    expect(messageRefus(undefined)).toBeNull();
  });

  it("écrit les dates simplement", () => {
    const maintenant = new Date("2027-01-02T08:00:00Z");
    expect(formaterJour("2027-01-02T00:00:00Z", maintenant)).toBe("Aujourd’hui");
    expect(formaterJour("2027-01-01T23:59:00Z", maintenant)).toBe("Hier");
    expect(formaterJour("2026-11-08T10:00:00Z", maintenant)).toBe("8 nov. 2026");
  });
});
