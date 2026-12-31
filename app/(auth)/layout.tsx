import { Couverture } from "@/components/memokit/couverture";
import { Logo } from "@/components/memokit/logo";
import { VITRINE } from "@/lib/catalogue/vitrine";
import { cn } from "@/lib/utils";

// Trois livres posés en éventail. Celui du milieu se lit en premier : un sujet court, qui parle à tout le monde.
const LIVRES = [
  { slug: "humidite-sols-reseau-lora", place: "-rotate-8 translate-y-6" },
  { slug: "detection-fraudes-paiements-mobiles", place: "z-10 -mx-10" },
  { slug: "integration-deploiement-continus", place: "rotate-8 translate-y-6" },
].map(({ slug, place }) => ({ theme: { ...VITRINE.find((sujet) => sujet.slug === slug)!, domaine_nom: "" }, place }));

export default function MiseEnPageCompte({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col gap-10 overflow-hidden bg-champ px-6 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-[44%] lg:max-w-2xl lg:px-12 lg:pt-10 lg:pb-0">
        <Logo surSoleil />
        <p className="max-w-[14ch] font-heading text-[46px] leading-[1.04] font-bold tracking-tight max-lg:hidden xl:text-[54px]">
          Ton mémoire commence par un bon sujet.
        </p>
        <div aria-hidden="true" className="mt-auto -mb-16 flex justify-center max-lg:hidden">
          {LIVRES.map(({ theme, place }) => (
            <Couverture key={theme.slug} theme={theme} titre="p" className={cn("w-52 shrink-0", place)} />
          ))}
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center px-5 py-9 sm:px-6 lg:items-center lg:py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
