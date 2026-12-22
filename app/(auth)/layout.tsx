import { Check, FileText, ListTree, type LucideIcon } from "lucide-react";

import { Logo } from "@/components/memokit/logo";

const ATOUTS: { Icone: LucideIcon; titre: string; texte: string }[] = [
  { Icone: Check, titre: "Thèmes vérifiés", texte: "Relus avant publication, ancrés dans le contexte togolais." },
  { Icone: ListTree, titre: "Plusieurs approches par thème", texte: "Compare les technologies et les livrables avant de choisir." },
  { Icone: FileText, titre: "Documents modèles en PDF", texte: "Cahier des charges, analyse, conception, document stratégique." },
];

export default function MiseEnPageCompte({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-white lg:flex-row">
      <aside className="flex flex-col justify-between gap-12 bg-marine px-6 py-5 text-white lg:w-2/5 lg:max-w-xl lg:px-14 lg:py-12">
        <Logo variante="clair" />
        <div className="hidden max-w-md flex-col gap-8 lg:flex">
          <p className="text-4xl leading-tight font-extrabold tracking-tight">Ton mémoire commence par un bon thème.</p>
          <ul className="flex flex-col gap-5">
            {ATOUTS.map(({ Icone, titre, texte }) => (
              <li key={titre} className="flex items-start gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ambre/15 text-amber-300">
                  <Icone aria-hidden="true" className="size-4.5" />
                </span>
                <div>
                  <p className="font-bold">{titre}</p>
                  <p className="text-[15px] text-slate-300">{texte}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden text-sm text-slate-400 lg:block">
          Gratuit pour tous les étudiants de L3 informatique au Togo.
        </p>
      </aside>
      <main className="flex flex-1 items-start justify-center px-6 py-10 lg:items-center lg:py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
