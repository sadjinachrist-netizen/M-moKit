/**
 * Couverture d'un thème, dessinée à partir de son adresse : une couleur et un carreau tissé par domaine, une
 * disposition par thème. La même adresse donne toujours le même dessin. Fonctions pures.
 */

type Dessin = (a: string, b: string, c: string, plein: boolean) => string;

// Carreaux de 40 × 40. Le fin contour de même couleur évite un filet clair entre deux carreaux voisins.
const CARREAUX = {
  oeil: (a, b, c, plein) =>
    `<path d="M0 20Q20-6 40 20 20 46 0 20z" fill="${a}"/><circle cx="20" cy="20" r="${plein ? 9 : 7}" fill="${b}"/><circle cx="20" cy="20" r="3.5" fill="${c}"/>`,
  arc: (a, b, c, plein) =>
    `<path d="M0 0h40A40 40 0 0 1 0 40z" fill="${a}" stroke="${a}" stroke-width=".6"/><path d="M0 0h22A22 22 0 0 1 0 22z" fill="${b}" stroke="${b}" stroke-width=".6"/>${plein ? `<circle cx="33" cy="33" r="5" fill="${c}"/>` : ""}`,
  serrure: (a, b, c, plein) =>
    `<path d="M20 0L40 20 20 40 0 20z" fill="${a}"/><path d="M20 9L31 20 20 31 9 20z" fill="${b}"/>${plein ? `<path d="M20 13a4 4 0 0 1 2.2 7.3L24 27h-8l1.8-6.7A4 4 0 0 1 20 13z" fill="${c}"/>` : ""}`,
  onde: (a, b, c, plein) =>
    `<circle r="40" fill="${a}"/><circle r="29" fill="${plein ? c : b}"/><circle r="18" fill="${a}"/><circle r="8" fill="${b}"/>`,
  escalier: (a, b, c, plein) =>
    `<path d="M0 40V30h10V20h10V10h10V0h10v40z" fill="${a}"/><path d="M10 40V30h10V20h10V10h10v30z" fill="${plein ? c : b}"/><path d="M20 40V30h10V20h10v20z" fill="${a}"/>`,
  barres: (a, b, c, plein) =>
    `<path d="M2 40V${plein ? 8 : 22}h10v${plein ? 32 : 18}zM28 40V${plein ? 16 : 4}h10v${plein ? 24 : 36}z" fill="${a}"/><path d="M15 40V${plein ? 22 : 12}h10v${plein ? 18 : 28}z" fill="${plein ? c : b}"/>`,
} satisfies Record<string, Dessin>;
type Carreau = keyof typeof CARREAUX;

const TOURNANTS: Carreau[] = ["arc", "onde", "escalier"];

/** `fond` porte du texte blanc : contraste d'au moins 4,5. */
export type Habillage = { fond: string; fonce: string; clair: string; vif: string; carreau: Carreau };

const HABILLAGES: Record<string, Habillage> = {
  "intelligence-artificielle": { fond: "#c93f22", fonce: "#8f2712", clair: "#f58a62", vif: "#ffc52e", carreau: "oeil" },
  "developpement-applications": { fond: "#2355c4", fonce: "#163a8c", clair: "#7fa6f5", vif: "#ffc52e", carreau: "arc" },
  cybersecurite: { fond: "#5b2350", fonce: "#3a1233", clair: "#c77fb4", vif: "#ffb43a", carreau: "serrure" },
  reseaux: { fond: "#0b7074", fonce: "#054c50", clair: "#62c4bf", vif: "#ffd45e", carreau: "onde" },
  "genie-logiciel": { fond: "#b83272", fonce: "#7d1b4b", clair: "#f28fb9", vif: "#ffc52e", carreau: "escalier" },
  "big-data": { fond: "#2a7647", fonce: "#174d2c", clair: "#84c78f", vif: "#ffc52e", carreau: "barres" },
};

// Pour un domaine ajouté depuis l'administration.
const AUTRES: Habillage[] = [
  { fond: "#7a4a1d", fonce: "#52300f", clair: "#d3a06a", vif: "#ffc52e", carreau: "escalier" },
  { fond: "#43505c", fonce: "#2a333c", clair: "#9fb0c0", vif: "#ffc52e", carreau: "serrure" },
  { fond: "#646c12", fonce: "#434908", clair: "#c3cb62", vif: "#ffd45e", carreau: "arc" },
];

/** Suite de nombres entre 0 et 1, toujours la même pour un même texte. */
function hasard(graine: string) {
  let h = 2166136261;
  for (let i = 0; i < graine.length; i++) h = Math.imul(h ^ graine.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export const habillage = (domaine: string): Habillage =>
  Object.hasOwn(HABILLAGES, domaine) ? HABILLAGES[domaine] : AUTRES[Math.floor(hasard(domaine)() * AUTRES.length)];

/** Contenu SVG du motif. Le texte reçu ne sert que de graine : il n'est jamais écrit dans le dessin. */
export function dessinerMotif(domaine: string, graine: string, colonnes: number, lignes: number) {
  const { fonce, clair, vif, carreau } = habillage(domaine);
  const suivant = hasard(graine);
  let dessin = "";
  for (let y = 0; y < lignes; y++) {
    for (let x = 0; x < colonnes; x++) {
      const plein = suivant() > 0.55;
      const angle = TOURNANTS.includes(carreau) ? 90 * Math.floor(suivant() * 4) : 0;
      const [a, b] = (x + y) % 2 ? [fonce, clair] : [clair, fonce];
      const trace = CARREAUX[carreau](a, b, vif, plein);
      dessin += `<svg x="${x * 40}" y="${y * 40}" width="40" height="40">${angle ? `<g transform="rotate(${angle} 20 20)">${trace}</g>` : trace}</svg>`;
    }
  }
  return dessin;
}

/** Hauteur d'un dos de livre sur l'étagère, en pixels. */
export const hauteurDos = (graine: string) => Math.round(244 + hasard(graine)() * 56);
