/** Filtres du catalogue, entièrement portés par l'URL : une recherche se partage et se retrouve. Partagé client/serveur. */

export const NIVEAUX = [
  { valeur: "debutant", libelle: "Débutant" },
  { valeur: "intermediaire", libelle: "Intermédiaire" },
  { valeur: "avance", libelle: "Avancé" },
] as const;

export const DUREES = [
  { valeur: "1-3", libelle: "1 à 3 mois", mois: [1, 2, 3] },
  { valeur: "4-6", libelle: "4 à 6 mois", mois: [4, 5, 6] },
] as const;

export const TRIS = [
  { valeur: "recents", libelle: "Plus récents" },
  { valeur: "populaires", libelle: "Plus populaires" },
] as const;

export type Niveau = (typeof NIVEAUX)[number]["valeur"];

export type Filtres = {
  q: string;
  domaine: string[];
  niveau: string[];
  duree: string[];
  techno: string;
  tri: string;
  page: number;
};

type Parametres = Record<string, string | string[] | undefined>;

const liste = (valeur: string | string[] | undefined) => [...new Set([valeur ?? []].flat())];
const texte = (valeur: string | string[] | undefined) => (liste(valeur)[0] ?? "").trim().slice(0, 80);
const connues = (valeurs: string[], options: readonly { valeur: string }[]) =>
  valeurs.filter((v) => options.some((o) => o.valeur === v));

/** Lit l'URL sans lui faire confiance : toute valeur inconnue est ignorée. */
export function lireFiltres(p: Parametres): Filtres {
  const page = Number(texte(p.page));
  return {
    q: texte(p.q),
    domaine: liste(p.domaine).filter((slug) => /^[a-z0-9-]{1,60}$/.test(slug)),
    niveau: connues(liste(p.niveau), NIVEAUX),
    duree: connues(liste(p.duree), DUREES),
    techno: texte(p.techno),
    tri: connues(liste(p.tri), TRIS)[0] ?? "recents",
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

export const filtresDeLAdresse = (p: URLSearchParams) =>
  lireFiltres(Object.fromEntries([...new Set(p.keys())].map((cle) => [cle, p.getAll(cle)])));

/** Adresse du catalogue pour ces filtres ; les valeurs par défaut n'y figurent pas. */
export function adresseCatalogue(f: Partial<Filtres>) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const cle of ["domaine", "niveau", "duree"] as const) f[cle]?.forEach((v) => p.append(cle, v));
  if (f.techno) p.set("techno", f.techno);
  if (f.tri && f.tri !== "recents") p.set("tri", f.tri);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  const recherche = p.toString();
  return recherche ? `/catalogue?${recherche}` : "/catalogue";
}

/** Minuscules, sans accents : « Réseaux » et « reseaux » se valent. */
export const normaliser = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/œ/g, "oe").trim();

/**
 * Requête plein texte PostgreSQL : tous les mots, chacun accepté dès son début (« mani » trouve « manioc »).
 * Seuls les lettres et chiffres passent, donc rien à échapper. Chaîne vide s'il ne reste aucun mot.
 */
export const requetePleinTexte = (q: string) =>
  normaliser(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .slice(0, 8)
    .map((mot) => `${mot}:*`)
    .join("&");
