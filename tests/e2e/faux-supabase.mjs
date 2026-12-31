// Faux Supabase local pour les tests de parcours : authentification en mémoire, base PostgreSQL embarquée.
// Aucun compte réel, aucun e-mail envoyé.
import { createServer } from "node:http";
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";

import { construireBase } from "../db/base.ts";
import { repondre } from "./faux-postgrest.mjs";

const PORT = Number(process.env.PORT ?? 54329);
const comptes = new Map(); // email -> { id, email, motDePasse, confirme, meta }
const jetons = new Map(); // access_token ou refresh_token -> id
const codes = new Map(); // code reçu par e-mail -> { id }
const courriers = []; // { email, type, lien }
const absents = new Set(); // chemins des PDF référencés mais jamais téléversés
const envoyes = new Map(); // chemin -> contenu des PDF téléversés pendant les tests
const PDF_MODELE = Buffer.from("%PDF-1.4\n%%EOF");

// Trois thèmes de démonstration (seed.sql), plus de quoi remplir une deuxième page du catalogue.
const db = await construireBase();
await db.exec(`
  insert into public.themes (domaine_id, titre, slug, resume, contexte, problematique, objectifs, niveau, duree_mois)
  select (select id from public.domaines where slug = 'reseaux'), 'Supervision du réseau du campus ' || n, 'supervision-campus-' || n,
         'Collecte des métriques et alertes.', 'Contexte.', 'Problématique ?', 'Superviser.', 'avance', 6
  from generate_series(1, 13) n;
  insert into public.approches (theme_id, ordre, titre, technologies)
  select t.id, o, 'Approche ' || o, '{Zabbix}' from public.themes t, generate_series(1, 2) o where t.slug like 'supervision-%';
  insert into public.documents (theme_id, type, titre, chemin, taille_ko)
  select id, 'cahier_des_charges', 'Cahier des charges modèle', 'themes/' || id || '/cahier_des_charges.pdf', 300
  from public.themes where slug like 'supervision-%';
  update public.themes set statut = 'publie', publie_le = now() - interval '30 days' where slug like 'supervision-%';
  insert into public.themes (domaine_id, titre, slug, resume)
  select id, 'Brouillon à ne pas montrer', 'brouillon-secret', 'Manioc secret.' from public.domaines where slug = 'big-data';
`);

const b64 = (objet) => Buffer.from(JSON.stringify(objet)).toString("base64url");
const parId = (id) => [...comptes.values()].find((c) => c.id === id);
const versUser = (c) => ({
  id: c.id, aud: "authenticated", role: "authenticated", email: c.email, email_confirmed_at: c.confirme ? c.creeLe : null,
  user_metadata: c.meta, app_metadata: {}, identities: [{ id: c.id, provider: "email" }], created_at: c.creeLe,
});

// Jetons signés comme ceux de Supabase (ES256) : le site les vérifie lui-même, avec la clé publique.
const cle = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwk = { ...cle.publicKey.export({ format: "jwk" }), kid: "cle-de-test", alg: "ES256", use: "sig" };

function session(compte) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const contenu = { sub: compte.id, email: compte.email, role: "authenticated", aud: "authenticated", exp, iat: exp - 3600, jti: randomUUID() };
  const base = `${b64({ alg: "ES256", typ: "JWT", kid: jwk.kid })}.${b64(contenu)}`;
  const access = `${base}.${sign("sha256", Buffer.from(base), { key: cle.privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  const refresh = randomUUID();
  jetons.set(access, compte.id).set(refresh, compte.id);
  return { access_token: access, refresh_token: refresh, token_type: "bearer", expires_in: 3600, expires_at: exp, user: versUser(compte) };
}

async function creer({ email, motDePasse, confirme = false, meta = {}, profil = {} }) {
  const compte = { id: randomUUID(), email, motDePasse, confirme, meta, creeLe: new Date().toISOString() };
  comptes.set(email, compte);
  await db.query("insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3, $4)", [
    compte.id, email, confirme ? compte.creeLe : null, JSON.stringify(meta),
  ]);
  await modifierProfil(compte.id, profil);
  return compte;
}

/** Change le rôle ou le statut comme le ferait l'éditeur SQL de Supabase. */
async function modifierProfil(id, { role = null, statut = null }) {
  await db.query(
    "update public.profils set role = coalesce($2::public.role_utilisateur, role), statut = coalesce($3::public.statut_compte, statut) where id = $1",
    [id, role, statut],
  );
}

function envoyer(compte, type, redirection) {
  const code = randomUUID();
  codes.set(code, { id: compte.id });
  const lien = new URL(redirection);
  lien.searchParams.set("code", code);
  courriers.push({ email: compte.email, type, lien: lien.toString() });
}

const refus = (statut, error_code, msg) => [statut, { code: statut, error_code, msg }];

async function traiter(req, url, corps) {
  const { pathname: p, searchParams: q } = url;
  const jeton = (req.headers.authorization ?? "").replace("Bearer ", "");
  const moi = parId(jetons.get(jeton));

  // ---- commandes réservées aux tests
  if (p === "/_test/compte") return [200, { id: (await creer(corps)).id }];
  if (p === "/_test/profil") return [200, await modifierProfil(comptes.get(corps.email).id, corps.profil)];
  if (p === "/_test/sql") return [200, (await db.query(corps.sql, corps.valeurs)).rows];
  if (p === "/_test/courrier") return [200, courriers.filter((c) => c.email === q.get("email")).at(-1) ?? null];
  if (p === "/_test/pdf-absent") return [200, { nb: absents.add(corps.chemin).size }];
  if (p === "/_test/fichiers") return [200, [...envoyes.keys()].filter((chemin) => chemin.includes(q.get("theme")))];
  if (p === "/_test/existe") return [200, comptes.has(q.get("email"))];

  // ---- authentification
  if (p === "/auth/v1/signup") {
    const existant = comptes.get(corps.email);
    if (existant?.confirme) return [200, { ...versUser(existant), id: randomUUID(), identities: [] }];
    const compte = existant ?? (await creer({ email: corps.email, motDePasse: corps.password, meta: corps.data }));
    envoyer(compte, "signup", q.get("redirect_to"));
    return [200, versUser(compte)];
  }
  if (p === "/auth/v1/token") {
    const type = q.get("grant_type");
    if (type === "password") {
      const compte = comptes.get(corps.email);
      if (!compte || compte.motDePasse !== corps.password) return refus(400, "invalid_credentials", "Invalid login credentials");
      return compte.confirme ? [200, session(compte)] : refus(400, "email_not_confirmed", "Email not confirmed");
    }
    if (type === "pkce") {
      const compte = parId(codes.get(corps.auth_code)?.id);
      codes.delete(corps.auth_code);
      if (!compte) return refus(404, "flow_state_not_found", "invalid flow state");
      compte.confirme = true;
      await db.query("update auth.users set email_confirmed_at = now() where id = $1", [compte.id]);
      return [200, session(compte)];
    }
    const compte = parId(jetons.get(corps.refresh_token));
    return compte ? [200, session(compte)] : refus(400, "refresh_token_not_found", "Invalid Refresh Token");
  }
  if (p === "/auth/v1/resend" || p === "/auth/v1/recover") {
    const compte = comptes.get(corps.email);
    if (compte) envoyer(compte, p.split("/").at(-1), q.get("redirect_to"));
    return [200, {}];
  }
  if (p === "/auth/v1/user") {
    if (!moi) return refus(403, "bad_jwt", "invalid JWT");
    if (req.method === "PUT") moi.motDePasse = corps.password;
    return [200, versUser(moi)];
  }
  if (p === "/auth/v1/logout") {
    if (q.get("scope") !== "others") jetons.delete(jeton);
    return [204, null];
  }
  if (p.startsWith("/auth/v1/admin/users/")) {
    const compte = parId(p.split("/").at(-1));
    if (!compte) return refus(404, "user_not_found", "User not found");
    if (req.method === "GET") return [200, versUser(compte)];
    comptes.delete(compte.email);
    await db.query("delete from auth.users where id = $1", [compte.id]);
    return [200, {}];
  }
  if (p === "/auth/v1/.well-known/jwks.json") return [200, { keys: [jwk] }];

  // ---- fichiers : le lien signé porte sa durée, pour que les tests puissent la vérifier
  const signature = "/storage/v1/object/sign/documents/";
  if (p.startsWith(signature)) {
    if (req.method === "GET") {
      const contenu = envoyes.get(p.slice(signature.length)) ?? PDF_MODELE;
      const entetes = { "content-type": "application/pdf", "content-disposition": `attachment; filename="${q.get("download")}"` };
      if (!req.headers.range) return [200, contenu, entetes];
      return [206, contenu.subarray(0, 8), { ...entetes, "content-range": `bytes 0-7/${contenu.length}` }];
    }
    if (req.headers.apikey !== "cle-secrete-de-test") return refus(403, "Unauthorized", "new row violates row-level security policy");
    const chemin = p.slice(signature.length);
    if (absents.has(chemin)) return [400, { statusCode: "404", error: "not_found", message: "Object not found" }];
    return [200, { signedURL: `/object/sign/documents/${chemin}?token=duree-${corps.expiresIn}` }];
  }

  const envoi = "/storage/v1/object/upload/sign/documents/";
  if (p.startsWith(envoi)) {
    const chemin = p.slice(envoi.length);
    if (req.method === "POST") {
      if (req.headers.apikey !== "cle-secrete-de-test") return refus(403, "Unauthorized", "new row violates row-level security policy");
      return [200, { url: `/object/upload/sign/documents/${chemin}?token=envoi` }];
    }
    if (q.get("token") !== "envoi") return refus(400, "InvalidJWT", "jwt malformed");
    envoyes.set(chemin, corps);
    return [200, { Key: `documents/${chemin}` }];
  }
  if (p === "/storage/v1/object/list/documents") {
    const { rows } = await db.query("select chemin from public.documents where chemin like $1", [`${corps.prefix}/%`]);
    const presents = new Set([...rows.map((r) => r.chemin).filter((c) => !absents.has(c)), ...[...envoyes.keys()].filter((c) => c.startsWith(`${corps.prefix}/`))]);
    return [200, [...presents].map((chemin) => ({ name: chemin.split("/").at(-1) }))];
  }
  if (p === "/storage/v1/object/documents" && req.method === "DELETE") {
    corps.prefixes.forEach((chemin) => envoyes.delete(chemin));
    return [200, []];
  }

  // ---- tables, vues et fonctions
  if (p.startsWith("/rest/v1/")) {
    const role = req.headers.apikey === "cle-secrete-de-test" ? "service_role" : moi ? "authenticated" : "anon";
    return repondre(db, { role, uid: moi?.id }, req.method, url, corps);
  }
  return [404, { message: `non simulé : ${req.method} ${p}` }];
}

createServer(async (req, res) => {
  // Le navigateur envoie les PDF directement au stockage, depuis l'adresse du site.
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  const morceaux = [];
  for await (const morceau of req) morceaux.push(morceau);
  const brut = Buffer.concat(morceaux);
  const corps = req.headers["content-type"] === "application/pdf" ? brut : brut.length ? JSON.parse(brut.toString()) : {};
  const [statut, reponse, entetes] = await traiter(req, new URL(req.url, `http://localhost:${PORT}`), corps);
  if (statut === 404 && reponse?.message) console.error(reponse.message);
  res.writeHead(statut, { "content-type": "application/json", ...cors, ...entetes });
  res.end(statut === 204 ? undefined : Buffer.isBuffer(reponse) ? reponse : JSON.stringify(reponse));
}).listen(PORT, () => console.log(`Faux Supabase sur le port ${PORT}`));
