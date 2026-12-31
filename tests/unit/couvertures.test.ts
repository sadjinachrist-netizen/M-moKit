import { describe, expect, test } from "vitest";

import { dessinerMotif, habillage, hauteurDos } from "@/lib/catalogue/couvertures";
import { typographier } from "@/lib/catalogue/textes";

const DOMAINES = ["intelligence-artificielle", "developpement-applications", "cybersecurite", "reseaux", "genie-logiciel", "big-data"];

/** Contraste du blanc sur une couleur (WCAG). */
function contrasteBlanc(hex: string) {
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * v + 0.0722 * b + 0.05);
}

describe("couvertures", () => {
  test("le même thème garde toujours le même dessin, deux thèmes en ont un différent", () => {
    expect(dessinerMotif("reseaux", "vpn", 5, 3)).toBe(dessinerMotif("reseaux", "vpn", 5, 3));
    expect(dessinerMotif("reseaux", "vpn", 5, 3)).not.toBe(dessinerMotif("reseaux", "lora", 5, 3));
    expect(hauteurDos("vpn")).toBe(hauteurDos("vpn"));
  });

  test("le texte blanc reste lisible sur chaque domaine, y compris ceux ajoutés dans l'administration", () => {
    const inconnus = Array.from({ length: 30 }, (_, i) => `domaine-${i}`);
    for (const slug of [...DOMAINES, ...inconnus, "constructor"]) expect(contrasteBlanc(habillage(slug).fond), slug).toBeGreaterThanOrEqual(4.5);
  });

  test("l'adresse ne sert que de graine : elle n'entre jamais dans le SVG", () => {
    expect(dessinerMotif('"><script>', '"><script>', 2, 2)).not.toContain("script");
  });
});

test("espace insécable avant la ponctuation double, rien d'autre", () => {
  expect(typographier("Quoi ? « Oui » : 5 % fin")).toBe("Quoi\u00a0? «\u00a0Oui\u00a0»\u00a0: 5\u00a0% fin");
});
