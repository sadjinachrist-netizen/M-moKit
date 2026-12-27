import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { EditeurTheme } from "@/components/admin/editeur-theme";
import { adminCourant } from "@/lib/auth/utilisateur";
import { lireDomainesAdmin, lireFichiers, lireTags, lireThemeAdmin } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export const metadata: Metadata = { title: "Modifier un thème" };

export default async function PageModifierTheme({ params }: PageProps<"/admin/themes/[id]">) {
  const [{ id }] = await Promise.all([params, adminCourant()]);
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const [theme, domaines, tags, fichiers] = await Promise.all([
    lireThemeAdmin(supabase, id),
    lireDomainesAdmin(supabase),
    lireTags(supabase),
    lireFichiers(createServiceClient(), id),
  ]);
  if (!theme) notFound();
  return <EditeurTheme key={theme.id} theme={theme} domaines={domaines} tags={tags} fichiers={fichiers} />;
}
