import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { ACCUEIL_CONNECTE, estPageAdmin, estPageVisiteur, estProtegee } from "@/lib/auth/chemins";

/** Rafraîchit la session et protège les routes (cahier de conception, sections 5 et 8). */
export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, entetes) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          reponse = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => reponse.cookies.set(name, value, { ...options, httpOnly: true }));
          Object.entries(entetes).forEach(([cle, valeur]) => reponse.headers.set(cle, valeur));
        },
      },
    },
  );

  const rediriger = (chemin: string, parametres: Record<string, string> = {}) => {
    const url = new URL(chemin, request.url);
    Object.entries(parametres).forEach(([cle, valeur]) => url.searchParams.set(cle, valeur));
    const redirection = NextResponse.redirect(url);
    // Une session rafraîchie ou fermée pendant ce passage doit suivre la redirection.
    reponse.cookies.getAll().forEach((cookie) => redirection.cookies.set(cookie));
    return redirection;
  };

  const chemin = request.nextUrl.pathname;
  const { data } = await supabase.auth.getClaims();

  if (!data) {
    if (chemin === "/nouveau-mot-de-passe") return rediriger("/mot-de-passe-oublie", { erreur: "lien" });
    return estProtegee(chemin) ? rediriger("/connexion", { suite: chemin + request.nextUrl.search }) : reponse;
  }

  // Les pages lisent elles-mêmes le profil, en même temps que leurs données. Le relire ici ferait attendre chaque page.
  const lireProfil = () => supabase.from("profils").select("role, statut").eq("id", data.claims.sub).maybeSingle();

  if (estPageVisiteur(chemin)) {
    // RG-14 : la page a renvoyé ici un compte suspendu. Sa session se ferme maintenant, l'explication à l'écran.
    if (request.nextUrl.searchParams.get("erreur") === "suspendu") {
      const { data: profil, error } = await lireProfil();
      if (!error && profil?.statut !== "actif") {
        await supabase.auth.signOut({ scope: "local" });
        return reponse;
      }
    }
    return rediriger(ACCUEIL_CONNECTE);
  }

  // RG-16 : le back-office est réservé aux admins (refusé aussi si le rôle n'a pas pu être lu).
  if (estPageAdmin(chemin)) {
    const { data: profil } = await lireProfil();
    if (profil?.role !== "admin" || profil.statut !== "actif") return rediriger(ACCUEIL_CONNECTE);
  }

  return reponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/callback|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)"],
};
