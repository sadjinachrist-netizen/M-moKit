import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { COOKIE_SESSION } from "@/lib/auth/chemins";

/**
 * Client Supabase pour les Server Components, Server Actions et routes API.
 * Agit avec les droits de l'utilisateur connecté (session lue dans les cookies), donc soumis aux politiques RLS.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { name: COOKIE_SESSION },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            // httpOnly : la session n'est lue que par le serveur, un script injecté ne peut pas la voler.
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, { ...options, httpOnly: true }),
            );
          } catch {
            // Appelé depuis un Server Component : l'écriture des cookies est ignorée,
            // le rafraîchissement de session est assuré par le proxy (proxy.ts).
          }
        },
      },
    },
  );
}
