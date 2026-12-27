/** Règles du téléchargement (RG-08, RG-09), réglables par variables d'environnement. Fonctions pures. */

const entierPositif = (valeur: string | undefined, defaut: number) => {
  const n = Number(valeur);
  return Number.isInteger(n) && n > 0 ? n : defaut;
};

export const quotaDuJour = () => entierPositif(process.env.QUOTA_TELECHARGEMENTS_JOUR, 20);
export const dureeLien = () => entierPositif(process.env.DUREE_LIEN_SECONDES, 300);

/** Lomé est à UTC+0 : la journée du quota commence à minuit UTC, comme dans enregistrer_telechargement. */
export const debutDuJour = (maintenant: Date) => `${maintenant.toISOString().slice(0, 10)}T00:00:00Z`;

export const nomFichier = (type: string, slug: string) => `${type.replaceAll("_", "-")}-${slug}.pdf`;

/** Raisons d'un refus, passées dans l'adresse (?telechargement=…) pour être expliquées sur la page d'arrivée. */
export function messageRefus(code: string | string[] | undefined) {
  if (code === "quota") {
    return `Tu as atteint tes ${quotaDuJour()} téléchargements du jour. Le compteur repart à minuit, heure de Lomé.`;
  }
  if (code === "indisponible") return "Ce document n’est pas disponible pour le moment. Il n’a pas été décompté de ton quota.";
  if (code === "retire") return "Ce document n’existe pas ou n’est plus publié.";
  return null;
}
