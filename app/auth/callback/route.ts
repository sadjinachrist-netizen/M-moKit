import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { suiteSure } from "@/lib/auth/chemins";
import { createClient } from "@/lib/supabase/server";

/** Retour de Google et des liens reçus par e-mail : échange le code contre une session. */
export async function GET(request: NextRequest) {
  const parametres = request.nextUrl.searchParams;
  const suite = suiteSure(parametres.get("suite"));
  const code = parametres.get("code");
  const jeton = parametres.get("token_hash");
  const type = parametres.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let reussi = false;
  if (code) reussi = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (jeton && type) reussi = !(await supabase.auth.verifyOtp({ type, token_hash: jeton })).error;

  if (reussi) return NextResponse.redirect(new URL(suite, request.url));

  const page = suite === "/nouveau-mot-de-passe" ? "/mot-de-passe-oublie" : "/connexion";
  const erreur = parametres.get("error") === "access_denied" && !parametres.get("error_code") ? "refus" : "lien";
  return NextResponse.redirect(new URL(`${page}?erreur=${erreur}`, request.url));
}
