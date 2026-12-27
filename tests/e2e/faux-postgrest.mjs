// La petite partie de l'API REST de Supabase (PostgREST) utilisée par MémoKit, au-dessus d'un vrai PostgreSQL
// embarqué : migrations, droits et politiques RLS s'appliquent comme en production.

const nom = (s) => `"${s.trim().replaceAll('"', "")}"`;
const texte = (v) =>
  v === null ? "null" : `'${(typeof v === "object" ? JSON.stringify(v) : String(v)).replaceAll("'", "''")}'`;

/** Découpe sur les virgules qui ne sont ni entre parenthèses ni entre guillemets. */
function decouper(s) {
  const morceaux = [""];
  let niveau = 0;
  let guillemets = false;
  for (const c of s) {
    if (c === '"') guillemets = !guillemets;
    if (!guillemets) niveau += c === "(" ? 1 : c === ")" ? -1 : 0;
    if (c === "," && !guillemets && niveau === 0) morceaux.push("");
    else morceaux[morceaux.length - 1] += c;
  }
  return morceaux.map((m) => m.trim()).filter(Boolean);
}

/** « a, enfants(x) » : lignes liées par theme_id. « parent:tables(x) » : ligne désignée par la colonne parent_id. */
const colonnes = (select, table) =>
  decouper(select)
    .map((c) => {
      const parent = /^(\w+):(\w+)\((.*)\)$/s.exec(c);
      if (parent) {
        const [, alias, cible, champs] = parent;
        return `(select row_to_json(e) from (select ${colonnes(champs, cible)} from public.${nom(cible)} where id = public.${nom(table)}.${nom(`${alias}_id`)}) e) as ${nom(alias)}`;
      }
      const lien = /^(\w+)\((.*)\)$/s.exec(c);
      if (!lien) return c === "*" ? "*" : nom(c);
      return `(select coalesce(json_agg(e), '[]') from (select ${colonnes(lien[2], lien[1])} from public.${nom(lien[1])} where theme_id = public.${nom(table)}.id) e) as ${nom(lien[1])}`;
    })
    .join(", ");

function condition(colonne, expression) {
  const [, operateur, valeur] = /^([a-z]+(?:\(\w+\))?)\.(.*)$/s.exec(expression);
  const nue = valeur.replace(/^"(.*)"$/s, "$1");
  if (operateur === "in") {
    const valeurs = decouper(valeur.slice(1, -1)).map((v) => texte(v.replace(/^"(.*)"$/s, "$1")));
    return valeurs.length ? `${nom(colonne)}::text in (${valeurs})` : "false";
  }
  if (operateur === "fts(french)") return `${nom(colonne)} @@ to_tsquery('french', ${texte(nue)})`;
  const comparaison = { eq: "=", gte: ">=" }[operateur];
  if (!comparaison) throw new Error(`Opérateur non simulé : ${operateur}`);
  return `${nom(colonne)} ${comparaison} ${texte(nue)}`;
}

const RESERVES = new Set(["select", "order", "limit", "offset", "or", "columns", "on_conflict"]);

function filtre(q) {
  const conditions = [...q].filter(([cle]) => !RESERVES.has(cle)).map(([cle, valeur]) => condition(cle, valeur));
  for (const ou of q.getAll("or")) {
    const membres = decouper(ou.slice(1, -1)).map((m) => condition(m.slice(0, m.indexOf(".")), m.slice(m.indexOf(".") + 1)));
    conditions.push(`(${membres.join(" or ")})`);
  }
  return conditions.length ? ` where ${conditions.join(" and ")}` : "";
}

/** Exécute une requête REST avec le rôle et l'identité de l'appelant. Renvoie [statut, corps, en-têtes]. */
export async function repondre(db, { role, uid }, methode, url, corps) {
  const chemin = url.pathname.replace("/rest/v1/", "");
  const q = url.searchParams;
  try {
    return await db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
      await tx.exec(`set local role ${role}`);

      if (chemin.startsWith("rpc/")) {
        const args = Object.entries(corps).map(([cle, v]) => `${nom(cle)} => ${texte(v)}`);
        const { rows } = await tx.query(`select public.${nom(chemin.slice(4))}(${args}) as resultat`);
        return rows[0].resultat === "" || rows[0].resultat === null ? [204, null] : [200, rows[0].resultat];
      }
      const table = `public.${nom(chemin)}`;
      if (methode === "POST") {
        const cle = q.get("on_conflict");
        const siConflit = cle ? ` on conflict (${cle}) do update set ${Object.keys(corps).map((c) => `${nom(c)} = excluded.${nom(c)}`)}` : "";
        await tx.query(`insert into ${table} (${Object.keys(corps).map(nom)}) values (${Object.values(corps).map(texte)})${siConflit}`);
        return [201, null];
      }
      if (methode === "DELETE") {
        await tx.query(`delete from ${table}${filtre(q)}`);
        return [204, null];
      }
      if (methode === "PATCH") {
        const valeurs = Object.entries(corps).map(([cle, v]) => `${nom(cle)} = ${v === null ? "null" : texte(v)}`);
        await tx.query(`update ${table} set ${valeurs}${filtre(q)}`);
        return [204, null];
      }
      const ou = filtre(q);
      const total = (await tx.query(`select count(*)::int as n from ${table}${ou}`)).rows[0].n;
      const debut = Number(q.get("offset") ?? 0);
      if (debut > total) return [416, { code: "PGRST103", message: "Requested range not satisfiable" }];
      const tri = q.get("order")?.split(",").map((o) => `${nom(o.split(".")[0])} ${o.includes(".desc") ? "desc" : "asc"}`);
      const { rows } = await tx.query(
        `select ${colonnes(q.get("select") ?? "*", chemin)} from ${table}${ou}${tri ? ` order by ${tri}` : ""}` +
          `${q.has("limit") ? ` limit ${Number(q.get("limit"))}` : ""} offset ${debut}`,
      );
      return [200, rows, { "content-range": `${rows.length ? `${debut}-${debut + rows.length - 1}` : "*"}/${total}` }];
    });
  } catch (erreur) {
    console.error(`${methode} ${url.pathname}${url.search} : ${erreur.message}`);
    return [{ 42501: 403, 23503: 409, 23505: 409 }[erreur.code] ?? 400, { code: erreur.code, message: erreur.message, details: erreur.detail ?? null }];
  }
}
