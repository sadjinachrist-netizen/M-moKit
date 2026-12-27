/** Les quatre documents d'un thème (RG-11 : un de chaque type au plus), dans l'ordre d'affichage. */
export const TYPES_DOCUMENT = [
  { type: "cahier_des_charges", titre: "Cahier des charges modèle", contenu: "Contexte, besoins, contraintes" },
  { type: "cahier_analyse", titre: "Cahier d'analyse", contenu: "Cas d’utilisation, classes, séquences" },
  { type: "cahier_conception", titre: "Cahier de conception", contenu: "Architecture, données, choix techniques" },
  { type: "document_strategique", titre: "Document stratégique", contenu: "Note de cadrage, faisabilité, planning" },
] as const;

export type TypeDocument = (typeof TYPES_DOCUMENT)[number]["type"];

/** RG-10 : PDF de 5 Mo au plus. Le compartiment Supabase applique les mêmes limites. */
export const TAILLE_MAX = 5 * 1024 * 1024;

/** Raison de refuser un fichier, d'après sa taille et ses premiers octets (« %PDF- »), ou null s'il convient. */
export function refusPdf(taille: number, debut: Uint8Array) {
  if (new TextDecoder("latin1").decode(debut.slice(0, 5)) !== "%PDF-") return "Ce fichier n’est pas un PDF.";
  if (taille > TAILLE_MAX) return "Ce PDF dépasse 5 Mo. Compresse-le, puis réessaie.";
  return null;
}
