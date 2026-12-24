import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ThemeIntrouvable() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-white px-6 py-14 text-center">
      <h1 className="text-xl font-bold">Ce thème n’existe pas ou n’est plus publié</h1>
      <p className="max-w-md text-muted-foreground">Le catalogue contient tous les thèmes disponibles.</p>
      <Link href="/catalogue" className={cn(buttonVariants(), "h-11 px-5 text-base font-bold")}>
        Ouvrir le catalogue
      </Link>
    </div>
  );
}
