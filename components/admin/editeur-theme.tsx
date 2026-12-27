"use client";

import { ArrowUp, Check, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Alerte, Champ, ChampListe, ChampTexte } from "@/components/memokit/formulaire";
import { Button } from "@/components/ui/button";
import { depublierTheme, enregistrerTheme, publierTheme, supprimerTheme, type Resultat } from "@/lib/actions/admin";
import { NIVEAUX } from "@/lib/catalogue/filtres";
import { pluriel } from "@/lib/catalogue/textes";
import type { DomaineAdmin, ThemeAdmin } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";
import { conditionsPublication, FICHE_VIDE, NB_APPROCHES_MAX, TYPES_RESSOURCE, type FicheSaisie } from "@/lib/validation/theme";

import { BoutonConfirme } from "./bouton-confirme";
import { DocumentsTheme } from "./documents";
import { ListeMots } from "./liste-mots";
import { PuceStatut } from "./puce-statut";

type Approche = FicheSaisie["approches"][number];
type Ressource = FicheSaisie["ressources"][number];
type Message = { type: "erreur" | "succes"; texte: string };

const PAR_LIGNE = "Un élément par ligne.";
const QUITTER = "Tes modifications ne sont pas enregistrées. Quitter quand même ?";

function Section({ titre, note, children }: { titre: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-white p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">{titre}</h2>
        {note && <span className="text-sm text-muted-foreground">{note}</span>}
      </div>
      {children}
    </section>
  );
}

const BoutonAjout = (props: React.ComponentProps<typeof Button>) => (
  <Button
    type="button"
    variant="ghost"
    className="h-11 w-full gap-2 border border-dashed border-sarcelle text-[15px] font-semibold text-sarcelle-texte"
    {...props}
  />
);

/** Prévient avant de perdre un texte non enregistré, au rechargement comme au clic sur un lien du site. */
function useProtection(modifie: boolean) {
  useEffect(() => {
    if (!modifie) return;
    const fermer = (e: BeforeUnloadEvent) => e.preventDefault();
    const cliquer = (e: MouseEvent) => {
      const lien = (e.target as Element).closest("a[href]:not([target=_blank])");
      if (!lien || confirm(QUITTER)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", fermer);
    document.addEventListener("click", cliquer, true);
    return () => {
      window.removeEventListener("beforeunload", fermer);
      document.removeEventListener("click", cliquer, true);
    };
  }, [modifie]);
}

type EditeurProps = { theme?: ThemeAdmin; domaines: Pick<DomaineAdmin, "id" | "nom">[]; tags: string[]; fichiers?: string[] };

/** Next garde en mémoire les pages quittées. La clé repart de zéro : « Nouveau thème » ne rouvre pas la fiche précédente. */
export function EditeurTheme(props: EditeurProps) {
  const [passage, setPassage] = useState(0);
  useEffect(() => () => setPassage((n) => n + 1), []);
  return <Formulaire key={passage} {...props} />;
}

/** CU-15 et CU-16 : la fiche s'enregistre d'un bloc ; les PDF, eux, partent dès qu'ils sont choisis. */
function Formulaire({ theme, domaines, tags, fichiers = [] }: EditeurProps) {
  const router = useRouter();
  const [fiche, setFiche] = useState(theme?.fiche ?? FICHE_VIDE);
  const [enregistree, setEnregistree] = useState(() => JSON.stringify(theme?.fiche ?? FICHE_VIDE));
  const [champs, setChamps] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<Message>();
  const [enCours, demarrer] = useTransition();
  const modifie = JSON.stringify(fiche) !== enregistree;
  useProtection(modifie);

  const statut = theme?.statut ?? "brouillon";
  const conditions = conditionsPublication(fiche, theme?.documents.length ?? 0);
  const complet = conditions.every(({ ok }) => ok);

  const modifier = (partiel: Partial<FicheSaisie>) => setFiche((f) => ({ ...f, ...partiel }));
  const modifierApproche = (i: number, partiel: Partial<Approche>) =>
    modifier({ approches: fiche.approches.map((a, j) => (i === j ? { ...a, ...partiel } : a)) });
  const modifierRessource = (i: number, partiel: Partial<Ressource>) =>
    modifier({ ressources: fiche.ressources.map((r, j) => (i === j ? { ...r, ...partiel } : r)) });
  /** Valeur, modification et erreur d'un champ simple de la fiche. */
  const lier = (cle: Exclude<keyof FicheSaisie, "approches" | "ressources" | "tags">) => ({
    value: fiche[cle],
    onChange: (e: { target: { value: string } }) => modifier({ [cle]: e.target.value }),
    erreur: champs[cle],
  });

  const erreurSeule = (texte: string | undefined) => setMessage(texte ? { type: "erreur", texte } : undefined);

  function enregistrer() {
    demarrer(async () => {
      const envoyee = fiche;
      const resultat = await enregistrerTheme(theme?.id ?? null, envoyee);
      if ("erreur" in resultat) {
        setChamps(resultat.champs ?? {});
        return erreurSeule(resultat.erreur);
      }
      setChamps({});
      setEnregistree(JSON.stringify(envoyee));
      setMessage({ type: "succes", texte: "Fiche enregistrée." });
      if (!theme) router.replace(`/admin/themes/${resultat.id}`);
    });
  }

  function changerStatut(action: (id: string) => Promise<Resultat>, succes: string) {
    demarrer(async () => {
      const { erreur } = await action(theme!.id);
      setMessage(erreur ? { type: "erreur", texte: erreur } : { type: "succes", texte: succes });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <nav aria-label="Fil d’Ariane" className="text-sm text-muted-foreground">
            <Link href="/admin/themes" className="font-medium text-sarcelle-texte underline-offset-4 hover:underline">
              Thèmes
            </Link>{" "}
            › {theme ? "Modifier" : "Nouveau"}
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{theme ? "Modifier le thème" : "Nouveau thème"}</h1>
            <PuceStatut statut={statut} />
          </div>
        </div>
        {theme && statut === "publie" && (
          <Link href={`/themes/${theme.slug}`} target="_blank" className="font-semibold text-sarcelle-texte underline-offset-4 hover:underline">
            Voir la fiche publiée
          </Link>
        )}
      </header>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            enregistrer();
          }}
          className="flex min-w-0 flex-1 flex-col gap-5"
        >
          <Section titre="Informations">
            <Champ libelle="Titre" name="titre" maxLength={160} {...lier("titre")} />
            <div className="grid gap-4 sm:grid-cols-3">
              <ChampListe libelle="Domaine" name="domaine" {...lier("domaine_id")}>
                <option value="">Choisir…</option>
                {domaines.map(({ id, nom }) => (
                  <option key={id} value={id}>
                    {nom}
                  </option>
                ))}
              </ChampListe>
              <ChampListe libelle="Niveau" name="niveau" {...lier("niveau")}>
                <option value="">Choisir…</option>
                {NIVEAUX.map(({ valeur, libelle }) => (
                  <option key={valeur} value={valeur}>
                    {libelle}
                  </option>
                ))}
              </ChampListe>
              <ChampListe libelle="Durée" name="duree" {...lier("duree_mois")}>
                <option value="">Choisir…</option>
                {[1, 2, 3, 4, 5, 6].map((mois) => (
                  <option key={mois} value={mois}>
                    {mois} mois
                  </option>
                ))}
              </ChampListe>
            </div>
            <ListeMots
              libelle="Tags"
              minuscules
              mots={fiche.tags}
              suggestions={tags.filter((tag) => !fiche.tags.includes(tag))}
              onChange={(mots) => modifier({ tags: mots })}
              erreur={champs.tags}
              placeholder="Ajouter un tag…"
            />
          </Section>

          <Section titre="Contenu">
            <ChampTexte libelle="Résumé" name="resume" rows={2} aide="Une ou deux phrases, affichées sur la carte." {...lier("resume")} />
            <ChampTexte libelle="Contexte" name="contexte" rows={5} {...lier("contexte")} />
            <ChampTexte libelle="Problématique" name="problematique" rows={3} {...lier("problematique")} />
            <ChampTexte libelle="Objectifs" name="objectifs" aide={PAR_LIGNE} {...lier("objectifs")} />
            <ChampTexte libelle="Prérequis (facultatif)" name="prerequis" rows={3} aide={PAR_LIGNE} {...lier("prerequis")} />
            <ChampTexte libelle="Plan type du mémoire (facultatif)" name="plan" aide={PAR_LIGNE} {...lier("plan_type")} />
            <ChampTexte libelle="Pour aller plus loin (facultatif)" name="pistes" rows={3} aide={PAR_LIGNE} {...lier("pistes_extension")} />
          </Section>

          <Section titre="Approches" note={`${fiche.approches.length} sur ${NB_APPROCHES_MAX}`}>
            {fiche.approches.map((approche, i) => {
              const lettre = "ABC".charAt(i);
              return (
                <fieldset key={i} className="flex flex-col gap-4 rounded-lg border p-4">
                  <legend className="sr-only">Approche {lettre}</legend>
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-marine font-extrabold text-ambre">
                      {lettre}
                    </span>
                    <span className="flex-1" />
                    {i > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-10"
                        aria-label={`Monter l’approche ${lettre}`}
                        onClick={() => {
                          const approches = [...fiche.approches];
                          [approches[i - 1], approches[i]] = [approches[i], approches[i - 1]];
                          modifier({ approches });
                        }}
                      >
                        <ArrowUp aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-10 text-destructive"
                      aria-label={`Retirer l’approche ${lettre}`}
                      onClick={() => modifier({ approches: fiche.approches.filter((_, j) => j !== i) })}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                  <Champ
                    libelle="Titre de l’approche"
                    value={approche.titre}
                    onChange={(e) => modifierApproche(i, { titre: e.target.value })}
                    erreur={champs[`approches.${i}.titre`]}
                  />
                  <ChampTexte
                    libelle="Description"
                    rows={2}
                    value={approche.description}
                    onChange={(e) => modifierApproche(i, { description: e.target.value })}
                    erreur={champs[`approches.${i}.description`]}
                  />
                  <ListeMots
                    libelle="Technologies"
                    mots={approche.technologies}
                    onChange={(technologies) => modifierApproche(i, { technologies })}
                    erreur={champs[`approches.${i}.technologies`]}
                    placeholder="Flutter, FastAPI…"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Champ
                      libelle="Livrables"
                      value={approche.livrables}
                      onChange={(e) => modifierApproche(i, { livrables: e.target.value })}
                      erreur={champs[`approches.${i}.livrables`]}
                    />
                    <Champ
                      libelle="Point fort"
                      value={approche.points_forts}
                      onChange={(e) => modifierApproche(i, { points_forts: e.target.value })}
                      erreur={champs[`approches.${i}.points_forts`]}
                    />
                  </div>
                </fieldset>
              );
            })}
            {fiche.approches.length < NB_APPROCHES_MAX && (
              <BoutonAjout
                onClick={() =>
                  modifier({
                    approches: [...fiche.approches, { titre: "", description: "", technologies: [], livrables: "", points_forts: "" }],
                  })
                }
              >
                <Plus aria-hidden="true" />
                Ajouter une approche
              </BoutonAjout>
            )}
          </Section>

          <Section titre="Sources" note={pluriel(fiche.ressources.length, "source")}>
            {fiche.ressources.map((ressource, i) => (
              <fieldset key={i} className="flex flex-col gap-4 rounded-lg border p-4">
                <legend className="sr-only">Source {i + 1}</legend>
                <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
                  <Champ
                    libelle="Titre de la source"
                    value={ressource.titre}
                    onChange={(e) => modifierRessource(i, { titre: e.target.value })}
                    erreur={champs[`ressources.${i}.titre`]}
                  />
                  <ChampListe
                    libelle="Type"
                    value={ressource.type}
                    onChange={(e) => modifierRessource(i, { type: e.target.value as Ressource["type"] })}
                  >
                    {TYPES_RESSOURCE.map(({ valeur, libelle }) => (
                      <option key={valeur} value={valeur}>
                        {libelle}
                      </option>
                    ))}
                  </ChampListe>
                </div>
                <Champ
                  libelle="Adresse"
                  type="url"
                  placeholder="https://…"
                  value={ressource.url}
                  onChange={(e) => modifierRessource(i, { url: e.target.value })}
                  erreur={champs[`ressources.${i}.url`]}
                  action={
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-9 px-2 text-destructive"
                      aria-label={`Retirer la source ${i + 1}`}
                      onClick={() => modifier({ ressources: fiche.ressources.filter((_, j) => j !== i) })}
                    >
                      Retirer
                    </Button>
                  }
                />
              </fieldset>
            ))}
            <BoutonAjout onClick={() => modifier({ ressources: [...fiche.ressources, { titre: "", url: "", type: "article" }] })}>
              <Plus aria-hidden="true" />
              Ajouter une source
            </BoutonAjout>
          </Section>

          <Section titre="Documents PDF" note={`${theme?.documents.length ?? 0} sur 4`}>
            {theme ? (
              <>
                <p className="text-sm text-muted-foreground">PDF uniquement, 5 Mo maximum. Tu peux aussi glisser un fichier sur une ligne.</p>
                <DocumentsTheme idTheme={theme.id} documents={theme.documents} fichiers={fichiers} />
              </>
            ) : (
              <p className="text-muted-foreground">Enregistre d’abord la fiche, puis ajoute ses PDF ici.</p>
            )}
          </Section>
          {theme && statut !== "publie" && (
            <BoutonConfirme
              action={() => supprimerTheme(theme.id)}
              question="Supprimer ce thème et ses PDF ?"
              onErreur={erreurSeule}
              className="w-fit"
            >
              Supprimer le thème
            </BoutonConfirme>
          )}
        </form>

        <aside className="flex flex-col gap-4 rounded-xl border bg-white p-5 max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:rounded-none max-lg:border-x-0 max-lg:py-3 sm:max-lg:-mx-8 lg:sticky lg:top-6 lg:w-72 lg:shrink-0">
          <div aria-live="polite" className="empty:hidden">
            {message && <Alerte type={message.type}>{message.texte}</Alerte>}
          </div>
          <div className="flex gap-2.5 lg:flex-col">
            <Button type="button" disabled={enCours || !modifie} className="h-12 flex-1 text-base font-bold lg:flex-none" onClick={enregistrer}>
              {enCours && <LoaderCircle aria-hidden="true" className="animate-spin" />}
              {modifie || !theme ? "Enregistrer" : "Enregistré"}
            </Button>
            {theme && statut !== "publie" && (
              <Button
                type="button"
                variant="outline"
                disabled={enCours || modifie || !complet}
                className="h-12 flex-1 border-marine bg-white text-base font-bold lg:flex-none"
                onClick={() => changerStatut(publierTheme, "Thème publié : il est visible dans le catalogue.")}
              >
                Publier
              </Button>
            )}
            {theme && statut === "publie" && (
              <Button
                type="button"
                variant="outline"
                disabled={enCours}
                className="h-12 flex-1 bg-white text-base font-semibold lg:flex-none"
                onClick={() => changerStatut(depublierTheme, "Thème dépublié : il n’est plus dans le catalogue.")}
              >
                Dépublier
              </Button>
            )}
          </div>
          {/* Sur téléphone, la liste complète prendrait la moitié de l'écran : seul ce qui manque est cité. */}
          {theme && statut !== "publie" && (!complet || modifie) && (
            <p className="text-sm text-muted-foreground lg:hidden">
              {complet
                ? "Enregistre avant de publier."
                : `Pour publier, il manque : ${conditions
                    .filter(({ ok }) => !ok)
                    .map(({ libelle }) => libelle.toLowerCase())
                    .join(" ; ")}.`}
            </p>
          )}
          <div className="hidden flex-col gap-3 lg:flex">
            <h2 className="font-bold">{statut === "publie" ? "Contenu obligatoire" : "Avant publication"}</h2>
            <ul className="flex flex-col gap-2.5 text-[15px]">
              {conditions.map(({ libelle, ok }) => {
                const Icone = ok ? Check : X;
                return (
                  <li key={libelle} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex size-5.5 shrink-0 items-center justify-center rounded-full",
                        ok ? "bg-sarcelle-pale text-sarcelle-texte" : "bg-brique-pale text-destructive",
                      )}
                    >
                      <Icone aria-hidden="true" className="size-3.5" />
                      <span className="sr-only">{ok ? "Fait :" : "Manque :"}</span>
                    </span>
                    {libelle}
                  </li>
                );
              })}
            </ul>
            {statut !== "publie" && (
              <p className="text-sm text-muted-foreground">
                {!complet ? "Publication impossible tant que la fiche est incomplète." : modifie ? "Enregistre avant de publier." : "La fiche est prête."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
