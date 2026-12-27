import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/memokit/logo";
import { Navigation } from "@/components/memokit/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { seDeconnecter } from "@/lib/actions/compte";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { cn } from "@/lib/utils";

const cercle = "flex size-10 items-center justify-center rounded-full bg-sarcelle-pale text-sm font-bold text-sarcelle-texte";

async function Avatar() {
  const { prenom, nom, email, role } = await utilisateurCourant();
  const initiales = `${prenom.charAt(0)}${nom.charAt(0)}` || email.charAt(0);
  return (
    <>
      {role === "admin" && (
        <Link href="/admin" aria-label="Administration" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-10")}>
          <Settings aria-hidden="true" />
        </Link>
      )}
      <Link
        href="/profil"
        aria-label="Mon profil"
        className={`${cercle} uppercase outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
      >
        {initiales}
      </Link>
    </>
  );
}

export default function MiseEnPageEtudiant({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-6 py-3.5">
          <Logo />
          <div className="flex items-center gap-2 sm:order-last">
            <Suspense fallback={<span className={cercle} />}>
              <Avatar />
            </Suspense>
            <form action={seDeconnecter}>
              <Button type="submit" variant="ghost" size="icon" className="size-10" aria-label="Se déconnecter">
                <LogOut aria-hidden="true" />
              </Button>
            </form>
          </div>
          <Navigation />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-9">{children}</main>
    </div>
  );
}
