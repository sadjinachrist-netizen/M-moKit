import type { Metadata } from "next";

import { EditeurTheme } from "@/components/admin/editeur-theme";
import { adminCourant } from "@/lib/auth/utilisateur";
import { lireDomainesAdmin, lireTags } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Nouveau thème" };

export default async function PageNouveauTheme() {
  await adminCourant();
  const supabase = await createClient();
  const [domaines, tags] = await Promise.all([lireDomainesAdmin(supabase), lireTags(supabase)]);
  return <EditeurTheme domaines={domaines} tags={tags} />;
}
