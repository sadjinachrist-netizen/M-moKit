import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase avec la clé de service : contourne les politiques RLS.
 * À n'importer QUE dans la route de téléchargement et les actions d'administration
 * (cahier de conception, section 7). Ne jamais l'exposer au navigateur.
 */
export function createServiceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
