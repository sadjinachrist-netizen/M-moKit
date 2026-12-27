import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { NavigationAdmin } from "@/components/admin/navigation";
import { adminCourant } from "@/lib/auth/utilisateur";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Administration MémoKit" }, robots: { index: false } };

/** Le proxy a déjà filtré la route ; cette vérification fait foi. */
async function Reserve({ children }: { children: React.ReactNode }) {
  await adminCourant();
  return children;
}

export default function MiseEnPageAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col gap-4 bg-marine px-4 py-4 text-white lg:w-60 lg:shrink-0 lg:gap-7 lg:py-6">
        <div className="flex items-center justify-between gap-3 px-2 lg:flex-col lg:items-start">
          <p className="flex items-center gap-2.5 text-lg font-bold">
            <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-ambre font-extrabold text-marine">
              M
            </span>
            <span className="leading-tight">
              MémoKit <span className="block text-[13px] font-normal text-[#a9b4ca]">Administration</span>
            </span>
          </p>
          <Link
            href="/tableau-de-bord"
            className="flex items-center gap-1.5 rounded-md py-1.5 text-sm text-[#c9d1e0] outline-none hover:text-white focus-visible:ring-3 focus-visible:ring-white/60"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Retour au site
          </Link>
        </div>
        <NavigationAdmin />
      </aside>
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<div aria-hidden="true" className="h-[70vh] animate-pulse rounded-xl border bg-white" />}>
            <Reserve>{children}</Reserve>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
