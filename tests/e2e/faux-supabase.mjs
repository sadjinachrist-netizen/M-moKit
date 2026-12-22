// Faux Supabase en mémoire pour les tests de parcours : l'authentification et les deux tables utiles au lot L3.
// Aucun compte réel, aucun e-mail envoyé. Les règles SQL et RLS sont testées à part, dans tests/db.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT ?? 54329);
const comptes = new Map(); // email -> { id, email, motDePasse, confirme, meta }
const profils = new Map(); // id -> profil
const jetons = new Map(); // access_token ou refresh_token -> id
const codes = new Map(); // code reçu par e-mail -> { id }
const courriers = []; // { email, type, lien }
let tentatives = []; // { email, reussie, tentee_le }

const b64 = (objet) => Buffer.from(JSON.stringify(objet)).toString("base64url");
const parId = (id) => [...comptes.values()].find((c) => c.id === id);
const versUser = (c) => ({
  id: c.id, aud: "authenticated", role: "authenticated", email: c.email, email_confirmed_at: c.confirme ? c.creeLe : null,
  user_metadata: c.meta, app_metadata: {}, identities: [{ id: c.id, provider: "email" }], created_at: c.creeLe,
});

function session(compte) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const access = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: compte.id, email: compte.email, role: "authenticated", aud: "authenticated", exp, iat: exp - 3600, jti: randomUUID() })}.${Buffer.from("signature").toString("base64url")}`;
  const refresh = randomUUID();
  jetons.set(access, compte.id).set(refresh, compte.id);
  return { access_token: access, refresh_token: refresh, token_type: "bearer", expires_in: 3600, expires_at: exp, user: versUser(compte) };
}

function creer({ email, motDePasse, confirme = false, meta = {}, profil = {} }) {
  const compte = { id: randomUUID(), email, motDePasse, confirme, meta, creeLe: new Date().toISOString() };
  comptes.set(email, compte);
  profils.set(compte.id, { id: compte.id, prenom: meta.prenom ?? "", nom: meta.nom ?? "", role: "etudiant", statut: "actif", etablissement: null, filiere: null, ville: null, ...profil });
  return compte;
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
  if (p === "/_test/compte") return [200, { id: creer(corps).id }];
  if (p === "/_test/profil") return [200, Object.assign(profils.get(comptes.get(corps.email).id), corps.profil)];
  if (p === "/_test/courrier") return [200, courriers.filter((c) => c.email === q.get("email")).at(-1) ?? null];
  if (p === "/_test/existe") return [200, comptes.has(q.get("email"))];

  // ---- authentification
  if (p === "/auth/v1/signup") {
    const existant = comptes.get(corps.email);
    if (existant?.confirme) return [200, { ...versUser(existant), id: randomUUID(), identities: [] }];
    const compte = existant ?? creer({ email: corps.email, motDePasse: corps.password, meta: corps.data });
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
    profils.delete(compte.id);
    return [200, {}];
  }
  if (p === "/auth/v1/.well-known/jwks.json") return [200, { keys: [] }];

  // ---- tables
  if (p === "/rest/v1/profils") {
    const id = q.get("id")?.replace("eq.", "");
    const visible = moi?.id === id ? profils.get(id) : undefined; // comme RLS : seulement sa propre ligne
    if (req.method === "PATCH" && visible) Object.assign(visible, corps);
    return [req.method === "PATCH" ? 204 : 200, req.method === "PATCH" ? null : visible ? [visible] : []];
  }
  if (p === "/rest/v1/tentatives_connexion") {
    if (req.method === "POST") {
      tentatives.unshift({ ...corps, tentee_le: new Date().toISOString() });
      return [201, null];
    }
    const depuis = q.get("tentee_le").replace("gte.", "");
    return [200, tentatives.filter((t) => t.email === q.get("email").replace("eq.", "") && t.tentee_le >= depuis).slice(0, Number(q.get("limit")))];
  }
  return [404, { message: `non simulé : ${req.method} ${p}` }];
}

createServer(async (req, res) => {
  let brut = "";
  for await (const morceau of req) brut += morceau;
  const [statut, reponse] = await traiter(req, new URL(req.url, `http://localhost:${PORT}`), brut ? JSON.parse(brut) : {});
  if (statut === 404 && reponse?.message) console.error(reponse.message);
  res.writeHead(statut, { "content-type": "application/json" });
  res.end(statut === 204 ? undefined : JSON.stringify(reponse));
}).listen(PORT, () => console.log(`Faux Supabase sur le port ${PORT}`));
