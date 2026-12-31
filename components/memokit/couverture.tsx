import { dessinerMotif, habillage } from "@/lib/catalogue/couvertures";
import { typographier } from "@/lib/catalogue/textes";
import { cn } from "@/lib/utils";

type Livre = { slug: string; titre: string; domaine_slug: string; domaine_nom: string };

export function Motif({ domaine, graine, colonnes, lignes, className }: { domaine: string; graine: string; colonnes: number; lignes: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${colonnes * 40} ${lignes * 40}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("block shrink-0", className)}
      dangerouslySetInnerHTML={{ __html: dessinerMotif(domaine, graine, colonnes, lignes) }}
    />
  );
}

/** Le thème en livre relié. Sur téléphone, le nom du domaine s'efface : la couleur et le motif suffisent. */
export function Couverture({ theme, titre: Titre = "h3", className }: { theme: Livre; titre?: "h3" | "p"; className?: string }) {
  return (
    <div
      style={{ backgroundColor: habillage(theme.domaine_slug).fond }}
      className={cn(
        "relative flex aspect-3/4 flex-col overflow-hidden rounded-l-[3px] rounded-r-[9px] text-white shadow-[0_1px_2px_#1d1a1633,0_10px_22px_-12px_#1d1a1688]",
        "after:absolute after:inset-y-0 after:left-0 after:w-2 after:bg-linear-to-r after:from-black/25 after:via-white/20 after:to-black/10",
        className,
      )}
    >
      <Motif domaine={theme.domaine_slug} graine={theme.slug} colonnes={5} lignes={3} className="w-full" />
      <Titre className="mt-[7%] mr-[8%] ml-[11%] line-clamp-5 font-heading text-[15px] leading-[1.17] font-semibold sm:text-[17px]">{typographier(theme.titre)}</Titre>
      <p className="mt-auto mr-[8%] mb-[6%] ml-[11%] text-[13px] max-sm:sr-only">{theme.domaine_nom}</p>
    </div>
  );
}

/** Repère de couleur d'un domaine ; plus clair en mode sombre, où le violet et le vert se perdraient. */
export function Pastille({ domaine, className }: { domaine: string; className: string }) {
  const { fond, clair } = habillage(domaine);
  return (
    <span
      aria-hidden="true"
      style={{ "--fond": fond, "--clair": clair } as React.CSSProperties}
      className={cn("shrink-0 rounded-xs bg-(--fond) dark:bg-(--clair)", className)}
    />
  );
}

/** Vignette d'un document, aux couleurs de son thème. */
export function Feuille({ domaine, graine }: { domaine: string; graine: string }) {
  return (
    <span aria-hidden="true" style={{ backgroundColor: habillage(domaine).fond }} className="h-12.5 w-9.5 shrink-0 overflow-hidden rounded-xs rounded-tr-lg">
      <Motif domaine={domaine} graine={graine} colonnes={2} lignes={3} className="size-full" />
    </span>
  );
}
