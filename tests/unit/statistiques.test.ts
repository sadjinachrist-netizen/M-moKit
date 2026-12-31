import { describe, expect, it } from "vitest";

import { jourDansPhrase } from "@/lib/catalogue/textes";
import { bornerPage } from "@/lib/queries/suivi";
import { comparer, debutPeriode, graduer, nommerTranche, PERIODES } from "@/lib/statistiques";

const maintenant = new Date("2027-02-08T10:00:00Z");

describe("Statistiques", () => {
  it("fait partir chaque période du bon jour", () => {
    expect(PERIODES.map((periode) => debutPeriode(periode, maintenant))).toEqual(["2027-02-02", "2027-01-10", "2026-11-10", "2026-03-01"]);
  });

  it("nomme les jours, les semaines et les mois", () => {
    expect(nommerTranche("2026-11-08", "jour")).toBe("8 nov.");
    expect(nommerTranche("2026-11-08", "semaine")).toBe("semaine du 8 nov.");
    expect(nommerTranche("2026-11-01", "mois")).toBe("nov. 2026");
  });

  it("gradue avec des entiers ronds qui couvrent le maximum", () => {
    expect([0, 1, 2, 3, 7, 11, 40, 41, 230].map(graduer)).toEqual([
      [0, 1], [0, 1], [0, 1, 2], [0, 2, 4], [0, 5, 10], [0, 10, 20], [0, 20, 40], [0, 50, 100], [0, 200, 400],
    ]);
  });

  it("compare à la période précédente", () => {
    expect(comparer(5, 2, "7 jours")).toBe("3 de plus que les 7 jours précédents");
    expect(comparer(0, 2, "3 mois")).toBe("2 de moins que les 3 mois précédents");
    expect(comparer(4, 4, "30 jours")).toBe("Autant que les 30 jours précédents");
  });
});

it("écrit une date dans une phrase et borne la page demandée", () => {
  expect(["2027-02-08", "2027-02-07", "2027-02-01"].map((jour) => jourDansPhrase(jour, maintenant))).toEqual(["aujourd’hui", "hier", "le 1 févr."]);
  expect([undefined, "abc", "-3", "2", "99"].map((page) => bornerPage(page, 25).page)).toEqual([1, 1, 1, 2, 3]);
  expect(bornerPage("1", 0)).toEqual({ page: 1, nbPages: 1 });
});
