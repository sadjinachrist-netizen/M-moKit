import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite, type Transaction } from "@electric-sql/pglite";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";

const DOSSIER_SUPABASE = path.resolve("supabase"); // lancé depuis la racine du projet

/**
 * Le strict minimum de l'environnement Supabase pour exécuter nos migrations hors de Supabase :
 * schémas auth et extensions, table auth.users, fonction auth.uid() et rôles de l'API.
 * Les privilèges par défaut sont ceux relevés sur notre projet Supabase (22/12/2026) : tables et séquences
 * accordées au seul service_role, fonctions exécutables par tous. Un droit oublié dans une migration se voit ici.
 */
const ENVIRONNEMENT_SUPABASE = `
create schema auth;
create schema extensions;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

/** Environnement Supabase simulé, migrations, puis données de démonstration. `avant` s'exécute avant les migrations. */
export async function construireBase(avant = "") {
  const db = await PGlite.create({ extensions: { unaccent } });
  await db.exec(ENVIRONNEMENT_SUPABASE);
  if (avant) await db.exec(avant);

  const dossierMigrations = path.join(DOSSIER_SUPABASE, "migrations");
  const migrations = readdirSync(dossierMigrations).filter((f) => f.endsWith(".sql")).sort();
  for (const fichier of migrations) {
    await db.exec(readFileSync(path.join(dossierMigrations, fichier), "utf8"));
  }
  await db.exec(readFileSync(path.join(DOSSIER_SUPABASE, "seed.sql"), "utf8"));
  return db;
}

let copieModele: ReturnType<PGlite["dumpDataDir"]> | undefined;

/** Base neuve et isolée pour un test : copie d'un modèle construit une seule fois, bien plus rapide que tout rejouer. */
export async function creerBase() {
  copieModele ??= construireBase().then(async (modele) => {
    const copie = await modele.dumpDataDir("none");
    await modele.close();
    return copie;
  });
  return PGlite.create({ extensions: { unaccent }, loadDataDir: await copieModele });
}

type Role = "anon" | "authenticated" | "service_role";

/**
 * Exécute `fn` comme le ferait l'API Supabase pour cet utilisateur : rôle de base de données + identifiant
 * dans la session. Tout se passe dans une transaction (annulée si `fn` lève une erreur).
 */
export function commeUtilisateur<T>(db: PGlite, uid: string | null, role: Role, fn: (tx: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${role}`);
    return fn(tx);
  });
}

/** Inscrit un utilisateur (le déclencheur creer_profil crée son profil). */
export async function creerUtilisateur(
  db: PGlite,
  email: string,
  { verifie = true, meta = {} as Record<string, string> } = {},
) {
  const resultat = await db.query<{ id: string }>(
    "insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3) returning id",
    [email, verifie ? new Date().toISOString() : null, JSON.stringify(meta)],
  );
  return resultat.rows[0].id;
}

/** Inscrit un administrateur : le rôle est attribué par SQL, comme prévu au cahier de conception. */
export async function creerAdmin(db: PGlite, email = "admin@memokit.tg") {
  const id = await creerUtilisateur(db, email);
  await db.query("update public.profils set role = 'admin' where id = $1", [id]);
  return id;
}

export const THEMES = {
  manioc: "11111111-1111-4111-8111-111111111111",
  phishing: "22222222-2222-4222-8222-222222222222",
  tontines: "33333333-3333-4333-8333-333333333333",
} as const;
