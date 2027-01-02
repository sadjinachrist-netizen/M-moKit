/** Règles d'accès aux routes (cahier de conception, section 8). Fonctions pures, partagées par le proxy et les actions. */

export const PAGES_ETUDIANT = ["/tableau-de-bord", "/catalogue", "/themes", "/favoris", "/telechargements", "/profil", "/parametres"];
export const PAGES_VISITEUR = ["/connexion", "/inscription", "/mot-de-passe-oublie"];

/** Nom du cookie de session. Le `matcher` de proxy.ts le recopie : Next.js n'y accepte que des constantes écrites sur place. */
export const COOKIE_SESSION = "memokit-session";

const sous = (chemin: string, racine: string) => chemin === racine || chemin.startsWith(`${racine}/`);

export const estPageAdmin = (chemin: string) => sous(chemin, "/admin");
export const estProtegee = (chemin: string) => estPageAdmin(chemin) || PAGES_ETUDIANT.some((p) => sous(chemin, p));
export const estPageVisiteur = (chemin: string) => PAGES_VISITEUR.includes(chemin);

export const ACCUEIL_CONNECTE = "/tableau-de-bord";

/** Où aller après la connexion : uniquement une page interne (jamais « //site-pirate.com » ni une autre origine). */
export function suiteSure(suite: string | null | undefined) {
  if (!suite?.startsWith("/")) return ACCUEIL_CONNECTE;
  const base = "https://interne.invalid";
  try {
    const url = new URL(suite, base);
    return url.origin === base ? url.pathname + url.search : ACCUEIL_CONNECTE;
  } catch {
    return ACCUEIL_CONNECTE;
  }
}
