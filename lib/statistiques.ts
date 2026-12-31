/** Périodes et échelles de la page Statistiques. Fonctions pures, dates à l'heure de Lomé (UTC). */

export const PERIODES = [
  { valeur: "7j", libelle: "7 jours", pas: "1 day", unite: "jour" },
  { valeur: "30j", libelle: "30 jours", pas: "1 day", unite: "jour" },
  { valeur: "3m", libelle: "3 mois", pas: "7 days", unite: "semaine" },
  { valeur: "12m", libelle: "12 mois", pas: "1 month", unite: "mois" },
] as const;
export type Periode = (typeof PERIODES)[number];

const enJour = (d: Date) => d.toISOString().slice(0, 10);

/** Premier jour de la période, aujourd'hui compris : 13 semaines pleines pour « 3 mois », 12 mois du calendrier pour « 12 mois ». */
export function debutPeriode({ valeur }: Periode, maintenant: Date) {
  if (valeur === "12m") return enJour(new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() - 11, 1)));
  const recul = { "7j": 6, "30j": 29, "3m": 90 }[valeur];
  return enJour(new Date(maintenant.getTime() - recul * 86_400_000));
}

/** « 8 nov. », « semaine du 8 nov. » ou « nov. 2026 ». */
export function nommerTranche(debut: string, unite: Periode["unite"]) {
  const format: Intl.DateTimeFormatOptions = unite === "mois" ? { month: "short", year: "numeric" } : { day: "numeric", month: "short" };
  const texte = new Date(debut).toLocaleDateString("fr-FR", { ...format, timeZone: "UTC" });
  return unite === "semaine" ? `semaine du ${texte}` : texte;
}

/** Graduations rondes et entières, de 0 à une valeur au moins égale au maximum : 7 donne 0, 5, 10. */
export function graduer(maximum: number) {
  const brut = Math.max(maximum, 1) / 2;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = Math.max(1, [1, 2, 5, 10].map((n) => n * puissance).find((n) => n >= brut)!);
  return maximum <= 1 ? [0, 1] : [0, pas, 2 * pas];
}

/** Évolution face à la période précédente, en nombre : un pourcentage n'a pas de sens sur de petits effectifs. */
export function comparer(actuel: number, avant: number, libelle: string) {
  const ecart = actuel - avant;
  if (ecart === 0) return `Autant que les ${libelle} précédents`;
  return `${Math.abs(ecart).toLocaleString("fr-FR")} de ${ecart > 0 ? "plus" : "moins"} que les ${libelle} précédents`;
}
