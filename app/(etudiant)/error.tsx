"use client";

import { Button } from "@/components/ui/button";

export default function Erreur({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-white px-6 py-14 text-center">
      <h1 className="text-xl font-bold">Cette page n’a pas pu se charger</h1>
      <p className="max-w-md text-muted-foreground">Vérifie ta connexion internet, puis réessaie.</p>
      <Button type="button" className="h-11 px-5 text-base font-bold" onClick={retry}>
        Réessayer
      </Button>
    </div>
  );
}
