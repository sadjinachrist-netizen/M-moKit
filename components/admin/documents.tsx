"use client";

import { FileText, TriangleAlert, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { Alerte } from "@/components/memokit/formulaire";
import { Button } from "@/components/ui/button";
import { confirmerEnvoi, preparerEnvoi, supprimerDocument } from "@/lib/actions/admin";
import { refusPdf, TYPES_DOCUMENT } from "@/lib/catalogue/documents";
import { formaterTaille } from "@/lib/catalogue/textes";
import type { DocumentAdmin } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

import { BoutonConfirme } from "./bouton-confirme";

type Modele = (typeof TYPES_DOCUMENT)[number];

/** Envoi direct du navigateur vers Supabase, avec la progression (utile sur une connexion lente). */
function televerser(url: string, fichier: File, onProgression: (pourcentage: number) => void) {
  return new Promise<boolean>((resoudre) => {
    const requete = new XMLHttpRequest();
    requete.open("PUT", url);
    requete.setRequestHeader("content-type", "application/pdf");
    requete.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    requete.upload.onprogress = (e) => e.lengthComputable && onProgression(Math.round((e.loaded / e.total) * 100));
    requete.onload = () => resoudre(requete.status >= 200 && requete.status < 300);
    requete.onerror = () => resoudre(false);
    requete.send(fichier);
  });
}

function LigneDocument({ idTheme, modele, document }: { idTheme: string; modele: Modele; document?: DocumentAdmin & { absent: boolean } }) {
  const champ = useRef<HTMLInputElement>(null);
  const [progression, setProgression] = useState<number>();
  const [erreur, setErreur] = useState<string>();
  const [survol, setSurvol] = useState(false);
  const enCours = progression !== undefined;

  async function envoyer(fichier: File | undefined) {
    if (!fichier || enCours) return;
    const refus = refusPdf(fichier.size, new Uint8Array(await fichier.slice(0, 8).arrayBuffer()));
    setErreur(refus ?? undefined);
    if (refus) return;
    setProgression(0);
    try {
      const envoi = await preparerEnvoi(idTheme, modele.type);
      if ("erreur" in envoi) return setErreur(envoi.erreur);
      if (!(await televerser(envoi.url, fichier, setProgression))) {
        return setErreur("L’envoi a échoué. Vérifie ta connexion, puis réessaie.");
      }
      setErreur((await confirmerEnvoi(idTheme, modele.type, envoi.chemin)).erreur);
    } catch {
      setErreur("L’envoi a échoué. Vérifie ta connexion, puis réessaie.");
    } finally {
      setProgression(undefined);
    }
  }

  return (
    <li
      onDragOver={(e) => {
        e.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSurvol(false);
        void envoyer(e.dataTransfer.files[0]);
      }}
      className={cn("flex flex-col gap-2 rounded-lg border p-3.5", !document && "border-dashed border-input", survol && "border-foret bg-foret-pale")}
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            document && !document.absent ? "bg-soleil-pale text-soleil-texte" : "bg-voile text-muted-foreground",
          )}
        >
          <FileText aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-[1_1_12rem]">
          <h3 className="font-semibold">{modele.titre}</h3>
          <p className="text-sm text-muted-foreground" role="status">
            {enCours ? (
              progression < 100 ? (
                `Envoi en cours : ${progression} %`
              ) : (
                "Vérification du fichier…"
              )
            ) : !document ? (
              "Manquant"
            ) : document.absent ? (
              <span className="flex items-center gap-1.5 font-medium text-laterite-texte">
                <TriangleAlert aria-hidden="true" className="size-4" />
                Annoncé, mais le fichier n’a jamais été envoyé
              </span>
            ) : (
              `PDF, ${formaterTaille(document.taille_ko)}`
            )}
          </p>
        </div>
        <input
          ref={champ}
          type="file"
          accept="application/pdf,.pdf"
          aria-label={`Fichier : ${modele.titre}`}
          className="hidden"
          onChange={(e) => {
            void envoyer(e.target.files?.[0]);
            e.target.value = ""; // le même fichier peut être choisi de nouveau
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={enCours}
          aria-label={`${document ? "Remplacer" : "Ajouter"} : ${modele.titre}`}
          className="h-10 gap-2 bg-background px-3.5 font-semibold"
          onClick={() => champ.current?.click()}
        >
          <Upload aria-hidden="true" />
          {document ? "Remplacer" : "Ajouter"}
        </Button>
        {document && !enCours && (
          <BoutonConfirme
            action={() => supprimerDocument(idTheme, modele.type)}
            question="Supprimer ce PDF ?"
            onErreur={setErreur}
            aria-label={`Supprimer : ${modele.titre}`}
          >
            Supprimer
          </BoutonConfirme>
        )}
      </div>
      {enCours && (
        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-voile">
          <div className="h-full rounded-full bg-foret transition-[width]" style={{ width: `${progression}%` }} />
        </div>
      )}
      {erreur && <Alerte>{erreur}</Alerte>}
    </li>
  );
}

export function DocumentsTheme({ idTheme, documents, fichiers }: { idTheme: string; documents: DocumentAdmin[]; fichiers: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {TYPES_DOCUMENT.map((modele) => {
        const document = documents.find(({ type }) => type === modele.type);
        return (
          <LigneDocument
            key={modele.type}
            idTheme={idTheme}
            modele={modele}
            document={document && { ...document, absent: !fichiers.includes(document.chemin) }}
          />
        );
      })}
    </ul>
  );
}
