/** Mise en forme des textes d'une fiche. Fonctions pures. */

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Découpe un champ de texte en éléments de liste : par ligne, sinon par point-virgule, sinon par phrase. */
export function enListe(texte: string | null): string[] {
  if (!texte?.trim()) return [];
  const separateur = texte.includes("\n") ? /\n+/ : texte.includes(";") ? /;/ : /(?<=[.!?])\s+(?=\p{Lu})/u;
  return texte
    .split(separateur)
    .map((element) => majuscule(element.replace(/^\s*[-•]\s*/, "").trim().replace(/\.$/, "")))
    .filter(Boolean);
}

export const formaterTaille = (ko: number) =>
  ko < 1024 ? `${ko} Ko` : `${(ko / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
