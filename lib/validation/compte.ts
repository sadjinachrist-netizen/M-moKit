import { z } from "zod";

import { nomOfficiel } from "@/lib/etablissements";

const email = z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide."));

/** RG-01 : 8 caractères au moins, avec une lettre et un chiffre. 72 octets : limite de l'algorithme de hachage. */
const nouveauMotDePasse = z
  .string()
  .min(8, "8 caractères au minimum.")
  .regex(/\p{L}/u, "Ajoute au moins une lettre.")
  .regex(/\d/, "Ajoute au moins un chiffre.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Mot de passe trop long.");

const nomPropre = (message: string) => z.string().trim().min(1, message).max(80, "80 caractères au maximum.");
const facultatif = z
  .string()
  .trim()
  .max(120, "120 caractères au maximum.")
  .transform((v) => v || null);

const memesMotsDePasse = {
  verifier: (v: { motDePasse: string; confirmation: string }) => v.motDePasse === v.confirmation,
  erreur: { path: ["confirmation"], message: "Les deux mots de passe sont différents." },
};

export const schemaConnexion = z.object({ email, motDePasse: z.string().min(1, "Saisis ton mot de passe.") });

export const schemaInscription = z
  .object({
    prenom: nomPropre("Saisis ton prénom."),
    nom: nomPropre("Saisis ton nom."),
    email,
    motDePasse: nouveauMotDePasse,
    confirmation: z.string(),
    conditions: z.literal("on", "Tu dois accepter les conditions pour créer un compte."),
  })
  .refine(memesMotsDePasse.verifier, memesMotsDePasse.erreur);

export const schemaEmail = z.object({ email });

export const schemaNouveauMotDePasse = z
  .object({ motDePasse: nouveauMotDePasse, confirmation: z.string() })
  .refine(memesMotsDePasse.verifier, memesMotsDePasse.erreur);

export const schemaProfil = z.object({
  prenom: nomPropre("Saisis ton prénom."),
  nom: nomPropre("Saisis ton nom."),
  etablissement: facultatif.transform((nom) => nom && nomOfficiel(nom)),
  filiere: facultatif,
  ville: facultatif,
});

/** Ce qu'une Server Action renvoie à son formulaire. Les mots de passe ne sont jamais renvoyés. */
export type EtatFormulaire = {
  erreurs?: Partial<Record<string, string>>;
  message?: string;
  succes?: string;
  valeurs?: Record<string, string>;
  /** Lien ou bouton à proposer sous le message d'erreur. */
  proposer?: "connexion" | "renvoi";
};

/** Valide un formulaire et prépare, en cas d'échec, l'état à réafficher (première erreur de chaque champ). */
export function valider<T extends z.ZodType>(schema: T, formulaire: FormData) {
  const brut: Record<string, string> = {};
  for (const [cle, valeur] of formulaire) if (typeof valeur === "string" && !cle.startsWith("$ACTION")) brut[cle] = valeur;

  const resultat = schema.safeParse(brut);
  if (resultat.success) return { ok: true as const, donnees: resultat.data as z.output<T>, valeurs: sansSecrets(brut) };

  const erreurs: Record<string, string> = {};
  for (const probleme of resultat.error.issues) erreurs[String(probleme.path[0])] ??= probleme.message;
  return { ok: false as const, etat: { erreurs, valeurs: sansSecrets(brut) } satisfies EtatFormulaire };
}

function sansSecrets(brut: Record<string, string>) {
  return Object.fromEntries(Object.entries(brut).filter(([cle]) => cle !== "motDePasse" && cle !== "confirmation"));
}
