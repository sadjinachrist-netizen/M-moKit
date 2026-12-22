-- MémoKit · migration 2 : fonctions métier, déclencheurs, vue du catalogue et politiques RLS
-- Référence : cahier de conception v1.0, sections 5 (sécurité) et 6 (logique métier en base).

-- ================================================================ Fonctions d'aide aux politiques
-- SECURITY DEFINER : elles lisent profils et auth.users sans repasser par les politiques (évite la récursion).

create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profils p
    where p.id = auth.uid() and p.role = 'admin' and p.statut = 'actif'
  );
$$;

-- Compte étudiant (ou admin) actif ET e-mail vérifié (RG-03, RG-14).
create or replace function public.est_actif()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profils p
    join auth.users u on u.id = p.id
    where p.id = auth.uid() and p.statut = 'actif' and u.email_confirmed_at is not null
  );
$$;

-- Compteurs globaux : ils ignorent RLS pour compter les favoris et téléchargements de TOUS les étudiants.
create or replace function public.nb_favoris(p_theme uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from public.favoris f where f.theme_id = p_theme;
$$;

create or replace function public.nb_telechargements(p_theme uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
  from public.telechargements x
  join public.documents d on d.id = x.document_id
  where d.theme_id = p_theme;
$$;

-- ================================================================ Comptes

-- À chaque inscription (e-mail ou Google), crée la ligne profils correspondante.
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  complet text := coalesce(meta ->> 'full_name', meta ->> 'name', '');
begin
  insert into public.profils (id, nom, prenom)
  values (
    new.id,
    coalesce(meta ->> 'nom', meta ->> 'family_name', nullif(btrim(substr(complet, length(split_part(complet, ' ', 1)) + 1)), ''), ''),
    coalesce(meta ->> 'prenom', meta ->> 'given_name', nullif(split_part(complet, ' ', 1), ''), '')
  );
  return new;
end;
$$;

create trigger creer_profil
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Comptes créés avant cette migration (projet Supabase partagé) : le déclencheur ne les a pas vus.
-- Ils reçoivent un profil étudiant ; le rôle admin s'attribue ensuite par SQL (RG-16).
insert into public.profils (id)
select u.id from auth.users u
on conflict (id) do nothing;

-- RG-16 : seul un admin peut changer un rôle ou un statut (en plus des droits par colonne plus bas).
-- SECURITY INVOKER : current_user vaut 'authenticated' pour une requête venant de l'API.
create or replace function public.proteger_profil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and (new.role is distinct from old.role or new.statut is distinct from old.statut)
     and not public.est_admin() then
    raise exception 'MODIFICATION_INTERDITE'
      using errcode = '42501', hint = 'Seul un administrateur peut changer le rôle ou le statut d''un compte.';
  end if;
  return new;
end;
$$;

create trigger proteger_profil
  before update on public.profils
  for each row execute function public.proteger_profil();

-- ================================================================ Thèmes

create or replace function public.maj_modifie_le()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le := now();
  if new.statut = 'publie' and new.publie_le is null then
    new.publie_le := now();
  end if;
  return new;
end;
$$;

create trigger maj_modifie_le
  before update on public.themes
  for each row execute function public.maj_modifie_le();

-- RG-05 : liste de ce qui manque pour publier (tableau vide = publiable). Utilisée par le back-office.
-- Droits de l'appelant : un étudiant n'obtient rien sur un brouillon (RLS).
create or replace function public.manques_publication(p_theme uuid)
returns text[]
language sql
stable
set search_path = ''
as $$
  select array_remove(array[
    case when coalesce(btrim(t.resume), '') = '' then 'résumé' end,
    case when coalesce(btrim(t.contexte), '') = '' then 'contexte' end,
    case when coalesce(btrim(t.problematique), '') = '' then 'problématique' end,
    case when coalesce(btrim(t.objectifs), '') = '' then 'objectifs' end,
    case when t.niveau is null then 'niveau' end,
    case when t.duree_mois is null then 'durée' end,
    case when (select count(*) from public.approches a where a.theme_id = t.id) < 2 then 'au moins 2 approches' end,
    case when not exists (select 1 from public.documents d where d.theme_id = t.id) then 'au moins 1 document' end
  ], null)
  from public.themes t
  where t.id = p_theme;
$$;

-- RG-05 appliquée quoi qu'il arrive : aucun thème ne devient « publie » s'il est incomplet,
-- même par une requête directe. Déclencheur AFTER : il voit la ligne déjà modifiée.
create or replace function public.controle_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_manques text[];
begin
  if new.statut = 'publie' and (tg_op = 'INSERT' or old.statut is distinct from 'publie') then
    v_manques := public.manques_publication(new.id);
    if v_manques is null or cardinality(v_manques) > 0 then -- en cas de doute, on refuse
      raise exception 'THEME_INCOMPLET'
        using errcode = 'P0001', detail = coalesce(array_to_string(v_manques, ', '), 'thème illisible');
    end if;
  end if;
  return null;
end;
$$;

create trigger controle_publication
  after insert or update of statut on public.themes
  for each row execute function public.controle_publication();

-- Cycle de vie : un thème publié doit être dépublié avant d'être supprimé.
create or replace function public.proteger_theme_publie()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.statut = 'publie' then
    raise exception 'THEME_PUBLIE'
      using errcode = 'P0001', hint = 'Dépublier le thème avant de le supprimer.';
  end if;
  return old;
end;
$$;

create trigger proteger_theme_publie
  before delete on public.themes
  for each row execute function public.proteger_theme_publie();

-- Publication depuis le back-office : renvoie les manques au lieu d'échouer, pour les afficher.
create or replace function public.publier_theme(p_theme uuid)
returns text[]
language plpgsql
set search_path = ''
as $$
declare
  v_manques text[];
begin
  if not public.est_admin() then
    raise exception 'ACCES_REFUSE' using errcode = '42501';
  end if;
  v_manques := public.manques_publication(p_theme);
  if v_manques is null then
    raise exception 'THEME_INTROUVABLE' using errcode = 'P0002';
  end if;
  if cardinality(v_manques) > 0 then
    return v_manques;
  end if;
  update public.themes set statut = 'publie' where id = p_theme;
  return '{}';
end;
$$;

-- ================================================================ Téléchargements et consultations
-- Appelées uniquement par le serveur (clé de service), après vérification de la session.

create or replace function public.enregistrer_telechargement(p_utilisateur uuid, p_document uuid, p_quota int default 20)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chemin text;
  v_nb int;
begin
  -- Verrou par utilisateur : deux téléchargements simultanés ne peuvent pas dépasser le quota.
  perform pg_advisory_xact_lock(hashtext(p_utilisateur::text));

  if not exists (select 1 from public.profils p where p.id = p_utilisateur and p.statut = 'actif') then
    raise exception 'COMPTE_INACTIF' using errcode = 'P0001';
  end if;

  select d.chemin into v_chemin
  from public.documents d
  join public.themes t on t.id = d.theme_id
  where d.id = p_document and t.statut = 'publie';
  if v_chemin is null then
    raise exception 'DOCUMENT_INDISPONIBLE' using errcode = 'P0001';
  end if;

  -- Lomé est à UTC+0 : le compteur repart à minuit heure locale (RG-08).
  select count(*) into v_nb
  from public.telechargements
  where utilisateur_id = p_utilisateur and telecharge_le >= date_trunc('day', now());
  if v_nb >= p_quota then
    raise exception 'QUOTA_ATTEINT' using errcode = 'P0001';
  end if;

  insert into public.telechargements (utilisateur_id, document_id) values (p_utilisateur, p_document);
  return v_chemin;
end;
$$;

create or replace function public.enregistrer_consultation(p_utilisateur uuid, p_theme uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.consultations (theme_id, utilisateur_id)
  values (p_theme, p_utilisateur)
  on conflict (theme_id, utilisateur_id, jour) do nothing;
$$;

revoke execute on function public.enregistrer_telechargement(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public.enregistrer_consultation(uuid, uuid) from public, anon, authenticated;
grant execute on function public.enregistrer_telechargement(uuid, uuid, int) to service_role;
grant execute on function public.enregistrer_consultation(uuid, uuid) to service_role;

-- ================================================================ Vue du catalogue
-- security_invoker : les politiques RLS de themes, domaines et tags s'appliquent à l'utilisateur.
create view public.vue_catalogue
with (security_invoker = true)
as
select
  t.id,
  t.slug,
  t.titre,
  t.resume,
  t.niveau,
  t.duree_mois,
  t.publie_le,
  t.recherche,
  d.id as domaine_id,
  d.nom as domaine_nom,
  d.slug as domaine_slug,
  coalesce(
    (select array_agg(g.libelle order by g.libelle)
     from public.theme_tags tt join public.tags g on g.id = tt.tag_id
     where tt.theme_id = t.id),
    '{}'
  ) as tags,
  public.nb_favoris(t.id) as nb_favoris,
  public.nb_telechargements(t.id) as nb_telechargements
from public.themes t
join public.domaines d on d.id = t.domaine_id
where t.statut = 'publie';

-- ================================================================ Row Level Security
alter table public.profils enable row level security;
alter table public.domaines enable row level security;
alter table public.themes enable row level security;
alter table public.approches enable row level security;
alter table public.ressources enable row level security;
alter table public.documents enable row level security;
alter table public.tags enable row level security;
alter table public.theme_tags enable row level security;
alter table public.favoris enable row level security;
alter table public.telechargements enable row level security;
alter table public.consultations enable row level security;
alter table public.signalements enable row level security;
alter table public.tentatives_connexion enable row level security; -- aucune politique : serveur uniquement

-- profils
create policy profils_lecture on public.profils
  for select to authenticated using (id = auth.uid() or public.est_admin());
create policy profils_modification on public.profils
  for update to authenticated
  using (id = auth.uid() or public.est_admin())
  with check (id = auth.uid() or public.est_admin());

-- domaines : publics (page /domaines référencée)
create policy domaines_lecture on public.domaines
  for select to anon, authenticated using (true);
create policy domaines_admin on public.domaines
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- themes : publiés pour les comptes actifs (RG-06), tout pour l'admin
create policy themes_lecture on public.themes
  for select to authenticated using ((statut = 'publie' and public.est_actif()) or public.est_admin());
create policy themes_admin on public.themes
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- contenu rattaché : visible si le thème parent est publié
create policy approches_lecture on public.approches
  for select to authenticated using (
    public.est_admin()
    or (public.est_actif() and exists (select 1 from public.themes t where t.id = theme_id and t.statut = 'publie'))
  );
create policy approches_admin on public.approches
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

create policy ressources_lecture on public.ressources
  for select to authenticated using (
    public.est_admin()
    or (public.est_actif() and exists (select 1 from public.themes t where t.id = theme_id and t.statut = 'publie'))
  );
create policy ressources_admin on public.ressources
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

create policy documents_lecture on public.documents
  for select to authenticated using (
    public.est_admin()
    or (public.est_actif() and exists (select 1 from public.themes t where t.id = theme_id and t.statut = 'publie'))
  );
create policy documents_admin on public.documents
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

create policy theme_tags_lecture on public.theme_tags
  for select to authenticated using (
    public.est_admin()
    or (public.est_actif() and exists (select 1 from public.themes t where t.id = theme_id and t.statut = 'publie'))
  );
create policy theme_tags_admin on public.theme_tags
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

create policy tags_lecture on public.tags
  for select to authenticated using (true);
create policy tags_admin on public.tags
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- favoris : chacun gère les siens, sur des thèmes publiés
create policy favoris_lecture on public.favoris
  for select to authenticated using (utilisateur_id = auth.uid() or public.est_admin());
create policy favoris_ajout on public.favoris
  for insert to authenticated with check (
    utilisateur_id = auth.uid()
    and public.est_actif()
    and exists (select 1 from public.themes t where t.id = theme_id and t.statut = 'publie')
  );
create policy favoris_retrait on public.favoris
  for delete to authenticated using (utilisateur_id = auth.uid());

-- telechargements : lecture de son historique ; écriture via enregistrer_telechargement uniquement
create policy telechargements_lecture on public.telechargements
  for select to authenticated using (utilisateur_id = auth.uid() or public.est_admin());

-- consultations : statistiques de l'admin ; écriture via enregistrer_consultation uniquement
create policy consultations_lecture on public.consultations
  for select to authenticated using (public.est_admin());

-- signalements
create policy signalements_lecture on public.signalements
  for select to authenticated using (utilisateur_id = auth.uid() or public.est_admin());
create policy signalements_creation on public.signalements
  for insert to authenticated with check (
    utilisateur_id = auth.uid() and statut = 'ouvert' and public.est_actif()
  );
create policy signalements_traitement on public.signalements
  for update to authenticated using (public.est_admin()) with check (public.est_admin());

-- ================================================================ Droits de l'API
-- Les droits par défaut varient selon les projets Supabase (les récents n'accordent rien à anon et authenticated).
-- On part donc de zéro et on accorde le strict nécessaire ; RLS filtre ensuite les lignes.
revoke all on
  public.profils, public.domaines, public.themes, public.approches, public.ressources, public.documents,
  public.tags, public.theme_tags, public.favoris, public.telechargements, public.consultations,
  public.signalements, public.tentatives_connexion, public.vue_catalogue
from anon, authenticated;

grant select on public.domaines to anon;

grant select on
  public.profils, public.domaines, public.themes, public.approches, public.ressources, public.documents,
  public.tags, public.theme_tags, public.favoris, public.telechargements, public.consultations,
  public.signalements, public.vue_catalogue
to authenticated;

-- Écritures du back-office : RLS les réserve aux admins.
grant insert, update, delete on
  public.domaines, public.themes, public.approches, public.ressources, public.documents, public.tags, public.theme_tags
to authenticated;

-- Droits par colonne : un étudiant ne peut modifier que ses informations personnelles (RG-16).
grant update (nom, prenom, etablissement, filiere, ville) on public.profils to authenticated;
grant insert, delete on public.favoris to authenticated;
grant insert, update on public.signalements to authenticated;

grant all on
  public.profils, public.domaines, public.themes, public.approches, public.ressources, public.documents,
  public.tags, public.theme_tags, public.favoris, public.telechargements, public.consultations,
  public.signalements, public.tentatives_connexion, public.vue_catalogue
to service_role;

-- Un visiteur non connecté n'a aucune fonction à appeler.
revoke execute on function
  public.est_admin(), public.est_actif(), public.nb_favoris(uuid), public.nb_telechargements(uuid),
  public.manques_publication(uuid), public.publier_theme(uuid)
from public, anon;
grant execute on function
  public.est_admin(), public.est_actif(), public.nb_favoris(uuid), public.nb_telechargements(uuid),
  public.manques_publication(uuid), public.publier_theme(uuid)
to authenticated, service_role;
