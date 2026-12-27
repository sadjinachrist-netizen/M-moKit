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

  if (estPageVisiteur(chemin)) return rediriger(ACCUEIL_CONNECTE);

  if (estProtegee(chemin)) {
    const { data: profil, error } = await supabase
      .from("profils")
      .select("role, statut")
      .eq("id", data.claims.sub)
      .maybeSingle();

    // RG-14 : un compte suspendu est déconnecté dès la requête suivante.
    if (!error && profil?.statut !== "actif") {
      // Un lien préchargé en arrière-plan ne ferme pas la session : l'étudiant perdrait l'explication. Refusé ici, il est
      // redemandé comme une vraie page au clic, et c'est elle qui déconnecte.
      if (request.method === "GET" && request.headers.get("sec-fetch-dest") === "empty") {
        return new NextResponse(null, { status: 403 });
      }
      await supabase.auth.signOut({ scope: "local" });
      return rediriger("/connexion", { erreur: "suspendu" });
    }
    // RG-16 : le back-office est réservé aux admins (refusé aussi si le rôle n'a pas pu être lu).
    if (estPageAdmin(chemin) && profil?.role !== "admin") return rediriger(ACCUEIL_CONNECTE);
  }

  return reponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/callback|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)"],
};
