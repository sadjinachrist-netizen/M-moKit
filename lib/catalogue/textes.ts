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

/** « Aujourd’hui », « Hier », sinon « 8 nov. » (avec l'année si elle a changé). Dates à l'heure de Lomé (UTC). */
export function formaterJour(date: string, maintenant: Date) {
  const jour = (d: Date) => Math.floor(d.getTime() / 86_400_000);
  const quand = new Date(date);
  const ecart = jour(maintenant) - jour(quand);
  if (ecart === 0) return "Aujourd’hui";
  if (ecart === 1) return "Hier";
  const annee = quand.getUTCFullYear() === maintenant.getUTCFullYear() ? undefined : "numeric";
  return quand.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: annee, timeZone: "UTC" });
}

/** La même date dans une phrase : « aujourd’hui », « hier » ou « le 8 nov. ». */
export const jourDansPhrase = (date: string, maintenant: Date) =>
  formaterJour(date, maintenant).replace(/^(?=\d)/, "le ").replace(/^[AH]/, (c) => c.toLowerCase());

/** « Génie logiciel » devient « genie-logiciel » : l'adresse d'un domaine. */
export const enAdresse = (texte: string) =>
  texte
    .replace(/œ/gi, "oe")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Espace insécable avant « ? : ; ! » % » : la ponctuation ne passe jamais seule à la ligne. */
export const typographier = (texte: string) => texte.replace(/ (?=[?:;!»%])|(?<=«) /g, "\u00a0");

export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
