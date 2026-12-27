import { z } from "zod";

export const MOTIFS = [
  { valeur: "erreur", libelle: "Une erreur dans le contenu" },
  { valeur: "lien_casse", libelle: "Un lien qui ne marche plus" },
  { valeur: "autre", libelle: "Autre chose" },
] as const;

export const schemaSignalement = z.object({
  motif: z.enum(
    MOTIFS.map(({ valeur }) => valeur),
    "Choisis un motif.",
  ),
  message: z
    .string()
    .trim()
    .min(10, "Décris le problème en quelques mots (10 caractères au minimum).")
    .max(1000, "1000 caractères au maximum."),
});
