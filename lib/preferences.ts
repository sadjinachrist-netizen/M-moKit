/** Préférences d'affichage, gardées sur l'appareil. SCRIPT est le seul à les appliquer, avant l'affichage puis à chaque changement. */

export const APPARENCES = [
  { valeur: "clair", libelle: "Clair" },
  { valeur: "sombre", libelle: "Sombre" },
  { valeur: "appareil", libelle: "Comme mon appareil" },
] as const;

const DEFAUTS = { apparence: "clair", menu: "ouvert" };
type Cle = keyof typeof DEFAUTS;
const CHANGEMENT = "preferences";

export const SCRIPT = `(()=>{const h=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),f=()=>{try{const a=localStorage.getItem("apparence");h.classList.toggle("dark",a==="sombre"||a==="appareil"&&m.matches);h.dataset.menu=localStorage.getItem("menu")||"${DEFAUTS.menu}"}catch{}};f();m.addEventListener("change",f);addEventListener("storage",f);addEventListener("${CHANGEMENT}",f)})()`;

export function lirePreference(cle: Cle) {
  try {
    return localStorage.getItem(cle) ?? DEFAUTS[cle];
  } catch {
    return DEFAUTS[cle];
  }
}

export function changerPreference(cle: Cle, valeur: string) {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    return; // stockage refusé par le navigateur : l'affichage reste celui par défaut
  }
  window.dispatchEvent(new Event(CHANGEMENT));
}

/** Prévient aussi quand le réglage change dans un autre onglet. */
export function suivrePreferences(prevenir: () => void) {
  window.addEventListener(CHANGEMENT, prevenir);
  window.addEventListener("storage", prevenir);
  return () => {
    window.removeEventListener(CHANGEMENT, prevenir);
    window.removeEventListener("storage", prevenir);
  };
}
