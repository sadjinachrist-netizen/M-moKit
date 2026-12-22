"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useActionState, type ReactNode } from "react";

import {
  changerMotDePasse,
  continuerAvecGoogle,
  demanderReinitialisation,
  inscrire,
  renvoyerLien,
  seConnecter,
} from "@/lib/actions/compte";

import { Alerte, BoutonEnvoi, Champ, ChampMotDePasse } from "./formulaire";

const lien = "font-semibold text-sarcelle-texte underline-offset-4 hover:underline";
const googleActif = process.env.NEXT_PUBLIC_CONNEXION_GOOGLE === "true";
const AIDE_MOT_DE_PASSE = "8 caractères au minimum, avec une lettre et un chiffre.";

function BoutonGoogle({ champSuite }: { champSuite?: ReactNode }) {
  if (!googleActif) return null;
  return (
    <>
      <form action={continuerAvecGoogle}>
        {champSuite}
        <BoutonEnvoi variant="outline" className="border-input bg-white font-semibold">
          Continuer avec Google
        </BoutonEnvoi>
      </form>
      <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        ou
      </div>
    </>
  );
}

function VerifieTesMails({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4" role="status">
      <span className="flex size-12 items-center justify-center rounded-xl bg-sarcelle-pale text-sarcelle-texte">
        <MailCheck aria-hidden="true" className="size-6" />
      </span>
      <h2 className="text-xl font-bold">{titre}</h2>
      <div className="flex flex-col gap-3 text-muted-foreground">{children}</div>
    </div>
  );
}

function RenvoyerLien({ email }: { email: string }) {
  const [etat, action] = useActionState(renvoyerLien, {});
  if (etat.succes) return <p className="text-sm font-medium text-sarcelle-texte">{etat.succes}</p>;
  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="email" value={email} />
      <button type="submit" className={lien}>
        Renvoyer le lien
      </button>
      {etat.message && <p className="text-sm text-destructive">{etat.message}</p>}
    </form>
  );
}

export function FormulaireConnexion({ champSuite, alerte }: { champSuite?: ReactNode; alerte?: ReactNode }) {
  const [etat, action] = useActionState(seConnecter, {});
  return (
    <div className="flex flex-col gap-5">
      {!etat.message && alerte}
      <BoutonGoogle champSuite={champSuite} />
      <form action={action} className="flex flex-col gap-5" noValidate>
        {etat.message && (
          <Alerte>
            <p>{etat.message}</p>
            {etat.proposer === "renvoi" && <p>Pas reçu ? Utilise le bouton « Renvoyer le lien » plus bas.</p>}
          </Alerte>
        )}
        {champSuite}
        <Champ
          libelle="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={etat.valeurs?.email}
          erreur={etat.erreurs?.email}
        />
        <ChampMotDePasse
          libelle="Mot de passe"
          name="motDePasse"
          autoComplete="current-password"
          erreur={etat.erreurs?.motDePasse}
          action={
            <Link href="/mot-de-passe-oublie" className={`text-sm ${lien}`}>
              Mot de passe oublié ?
            </Link>
          }
        />
        <BoutonEnvoi>Se connecter</BoutonEnvoi>
      </form>
      {etat.proposer === "renvoi" && etat.valeurs?.email && <RenvoyerLien email={etat.valeurs.email} />}
      <p className="text-center text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className={lien}>
          Créer un compte
        </Link>
      </p>
    </div>
  );
}

export function FormulaireInscription() {
  const [etat, action] = useActionState(inscrire, {});
  if (etat.succes) {
    return (
      <VerifieTesMails titre="Vérifie ta boîte mail">
        <p>
          Nous avons envoyé un lien à <strong className="text-foreground">{etat.succes}</strong>. Clique dessus pour activer
          ton compte.
        </p>
        <p>Rien reçu ? Regarde dans tes courriers indésirables.</p>
        <RenvoyerLien email={etat.succes} />
      </VerifieTesMails>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <BoutonGoogle />
      <form action={action} className="flex flex-col gap-5" noValidate>
        {etat.message && (
          <Alerte>
            <p>{etat.message}</p>
            {etat.proposer === "connexion" && (
              <p>
                <Link href="/connexion" className="underline underline-offset-4">
                  Se connecter
                </Link>{" "}
                ou{" "}
                <Link href="/mot-de-passe-oublie" className="underline underline-offset-4">
                  réinitialiser le mot de passe
                </Link>
              </p>
            )}
          </Alerte>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ
            libelle="Prénom"
            name="prenom"
            autoComplete="given-name"
            defaultValue={etat.valeurs?.prenom}
            erreur={etat.erreurs?.prenom}
          />
          <Champ
            libelle="Nom"
            name="nom"
            autoComplete="family-name"
            defaultValue={etat.valeurs?.nom}
            erreur={etat.erreurs?.nom}
          />
        </div>
        <Champ
          libelle="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={etat.valeurs?.email}
          erreur={etat.erreurs?.email}
        />
        <ChampMotDePasse
          libelle="Mot de passe"
          name="motDePasse"
          autoComplete="new-password"
          aide={AIDE_MOT_DE_PASSE}
          erreur={etat.erreurs?.motDePasse}
        />
        <ChampMotDePasse
          libelle="Confirme le mot de passe"
          name="confirmation"
          autoComplete="new-password"
          erreur={etat.erreurs?.confirmation}
        />
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="conditions"
              defaultChecked={etat.valeurs?.conditions === "on"}
              aria-invalid={etat.erreurs?.conditions ? true : undefined}
              aria-describedby={etat.erreurs?.conditions ? "conditions-erreur" : undefined}
              className="mt-0.5 size-5 shrink-0 accent-marine"
            />
            <span>
              J’accepte les{" "}
              <Link href="/mentions-legales" target="_blank" className={lien}>
                conditions d’utilisation et la politique de confidentialité
              </Link>
              .
            </span>
          </label>
          {etat.erreurs?.conditions && (
            <p id="conditions-erreur" className="text-sm font-medium text-destructive">
              {etat.erreurs.conditions}
            </p>
          )}
        </div>
        <BoutonEnvoi>Créer mon compte</BoutonEnvoi>
      </form>
      <p className="text-center text-muted-foreground">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className={lien}>
          Se connecter
        </Link>
      </p>
    </div>
  );
}

export function FormulaireMotDePasseOublie({ alerte }: { alerte?: ReactNode }) {
  const [etat, action] = useActionState(demanderReinitialisation, {});
  if (etat.succes) {
    return (
      <VerifieTesMails titre="Vérifie ta boîte mail">
        <p>
          Si un compte existe pour <strong className="text-foreground">{etat.succes}</strong>, tu vas recevoir un lien pour
          choisir un nouveau mot de passe.
        </p>
        <p>Ouvre-le sur cet appareil, dans ce navigateur.</p>
        <Link href="/connexion" className={lien}>
          Retour à la connexion
        </Link>
      </VerifieTesMails>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {etat.message ? <Alerte>{etat.message}</Alerte> : alerte}
      <Champ
        libelle="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={etat.valeurs?.email}
        erreur={etat.erreurs?.email}
      />
      <BoutonEnvoi>Recevoir le lien</BoutonEnvoi>
      <Link href="/connexion" className={`text-center ${lien}`}>
        Retour à la connexion
      </Link>
    </form>
  );
}

export function FormulaireNouveauMotDePasse() {
  const [etat, action] = useActionState(changerMotDePasse, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {etat.message && <Alerte>{etat.message}</Alerte>}
      <ChampMotDePasse
        libelle="Nouveau mot de passe"
        name="motDePasse"
        autoComplete="new-password"
        aide={AIDE_MOT_DE_PASSE}
        erreur={etat.erreurs?.motDePasse}
      />
      <ChampMotDePasse
        libelle="Confirme le mot de passe"
        name="confirmation"
        autoComplete="new-password"
        erreur={etat.erreurs?.confirmation}
      />
      <BoutonEnvoi>Enregistrer</BoutonEnvoi>
    </form>
  );
}
