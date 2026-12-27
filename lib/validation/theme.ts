import { z } from "zod";

import { NIVEAUX } from "@/lib/catalogue/filtres";

export const TYPES_RESSOURCE = [
  { valeur: "article", libelle: "Article" },
  { valeur: "documentation", libelle: "Documentation" },
  { valeur: "dataset", libelle: "Jeu de données" },
  { valeur: "tutoriel", libelle: "Tutoriel" },
] as const;

export const NB_APPROCHES_MAX = 3;

const texte = (max: number) => z.string().trim().max(max, `${max} caractères au maximum.`);
const mots = (max: number) => z.array(texte(40).min(1)).max(max, `${max} au maximum.`);
const videOuNul = (valeur: unknown) => (valeur === "" ? null : valeur);

/** Un brouillon n'exige qu'un titre et un domaine ; le reste est contrôlé à la publication (RG-05). */
export const schemaTheme = z.object({
  titre: z.string().trim().min(10, "10 caractères au minimum.").max(160, "160 caractères au maximum."),
  domaine_id: z.coerce.number().int().positive("Choisis un domaine."),
  niveau: z.preprocess(
    videOuNul,
    z.enum(
      NIVEAUX.map(({ valeur }) => valeur),
      "Niveau inconnu.",
    ).nullable(),
  ),
  duree_mois: z.preprocess(videOuNul, z.coerce.number().int().min(1).max(6).nullable()),
  tags: mots(8),
  resume: texte(400),
  contexte: texte(4000),
  problematique: texte(1000),
  objectifs: texte(2000),
  prerequis: texte(2000),
  plan_type: texte(2000),
  pistes_extension: texte(2000),
  approches: z
    .array(
      z.object({
        titre: texte(120).min(1, "Donne un titre à l’approche."),
        description: texte(1000),
        technologies: mots(10),
        livrables: texte(500),
        points_forts: texte(500),
      }),
    )
    .max(NB_APPROCHES_MAX),
  ressources: z
    .array(
      z.object({
        titre: texte(160).min(1, "Donne un titre à la source."),
        url: z.string().trim().pipe(z.url({ protocol: /^https$/, message: "L’adresse doit commencer par https://" })),
        type: z.enum(
          TYPES_RESSOURCE.map(({ valeur }) => valeur),
          "Choisis un type.",
        ),
      }),
    )
    .max(15, "15 sources au maximum."),
});

/** La fiche telle qu'elle est saisie : les listes déroulantes vides valent "". */
export type FicheSaisie = Omit<z.output<typeof schemaTheme>, "domaine_id" | "niveau" | "duree_mois"> & {
  domaine_id: string;
  niveau: string;
  duree_mois: string;
};

export const FICHE_VIDE: FicheSaisie = {
  titre: "",
  domaine_id: "",
  niveau: "",
  duree_mois: "",
  tags: [],
  resume: "",
  contexte: "",
  problematique: "",
  objectifs: "",
  prerequis: "",
  plan_type: "",
  pistes_extension: "",
  approches: [],
  ressources: [],
};

/** Conditions de RG-05, affichées en direct. La base refait le même contrôle à la publication. */
export function conditionsPublication(fiche: FicheSaisie, nbDocuments: number) {
  const remplis = (...champs: string[]) => champs.every((champ) => champ.trim() !== "");
  return [
    { libelle: "Titre et résumé", ok: remplis(fiche.titre, fiche.resume) },
    { libelle: "Domaine, niveau et durée", ok: remplis(fiche.domaine_id, fiche.niveau, fiche.duree_mois) },
    { libelle: "Contexte, problématique et objectifs", ok: remplis(fiche.contexte, fiche.problematique, fiche.objectifs) },
    { libelle: `2 approches au minimum (${fiche.approches.length})`, ok: fiche.approches.length >= 2 },
    { libelle: `1 document au minimum (${nbDocuments})`, ok: nbDocuments >= 1 },
  ];
}

export const schemaDomaine = z.object({
  nom: z.string().trim().min(3, "3 caractères au minimum.").max(60, "60 caractères au maximum."),
  description: texte(200),
  ordre: z.coerce.number("Saisis un nombre.").int("Saisis un nombre entier.").min(0, "0 au minimum.").max(99, "99 au maximum."),
});
