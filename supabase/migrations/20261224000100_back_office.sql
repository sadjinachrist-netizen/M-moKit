-- MémoKit · migration 5 : back-office du contenu (lot L6)

-- RG-05 après la publication : un thème publié ne peut pas perdre un champ obligatoire, une 2e approche
-- ou son dernier document. Il faut d'abord le dépublier.
create or replace function public.garder_publie_complet()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_theme uuid;
  v_manques text[];
begin
  if tg_table_name = 'themes' then
    v_theme := new.id;
  else
    v_theme := old.theme_id;
  end if;
  if exists (select 1 from public.themes t where t.id = v_theme and t.statut = 'publie') then
    v_manques := public.manques_publication(v_theme);
    if cardinality(v_manques) > 0 then
      raise exception 'THEME_INCOMPLET' using errcode = 'P0001', detail = array_to_string(v_manques, ', ');
    end if;
  end if;
  return null;
end;
$$;

create trigger garder_publie_complet
  after update of resume, contexte, problematique, objectifs, niveau, duree_mois on public.themes
  for each row execute function public.garder_publie_complet();
create trigger garder_publie_complet
  after delete on public.approches
  for each row execute function public.garder_publie_complet();
create trigger garder_publie_complet
  after delete on public.documents
  for each row execute function public.garder_publie_complet();

-- CU-15 : crée (p_theme nul) ou met à jour une fiche avec ses tags, approches et ressources, en une seule transaction.
-- Droits de l'appelant : les politiques RLS s'appliquent. L'adresse suit le titre jusqu'à la première publication.
create or replace function public.enregistrer_theme(p_theme uuid, p_fiche jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_theme;
  v_titre text := btrim(p_fiche ->> 'titre');
  v_base text;
  v_slug text;
  v_numero int := 1;
  v_publie_le timestamptz;
begin
  if not public.est_admin() then
    raise exception 'ACCES_REFUSE' using errcode = '42501';
  end if;

  if v_id is null then
    insert into public.themes (domaine_id, titre, slug)
    values ((p_fiche ->> 'domaine_id')::smallint, v_titre, gen_random_uuid()::text)
    returning id into v_id;
  end if;

  select t.slug, t.publie_le into v_slug, v_publie_le from public.themes t where t.id = v_id for update;
  if not found then
    raise exception 'THEME_INTROUVABLE' using errcode = 'P0002';
  end if;

  if v_publie_le is null then
    v_base := btrim(left(btrim(regexp_replace(lower(public.f_unaccent(v_titre)), '[^a-z0-9]+', '-', 'g'), '-'), 80), '-');
    v_slug := v_base;
    while exists (select 1 from public.themes t where t.slug = v_slug and t.id <> v_id) loop
      v_numero := v_numero + 1;
      v_slug := v_base || '-' || v_numero;
    end loop;
  end if;

  -- Approches avant les champs : la fiche est contrôlée une fois tout le contenu en place.
  insert into public.approches (theme_id, ordre, titre, description, technologies, livrables, points_forts)
  select v_id, a.rang, btrim(a.contenu ->> 'titre'), btrim(a.contenu ->> 'description'),
         array(select jsonb_array_elements_text(a.contenu -> 'technologies')),
         btrim(a.contenu ->> 'livrables'), btrim(a.contenu ->> 'points_forts')
  from jsonb_array_elements(p_fiche -> 'approches') with ordinality as a (contenu, rang)
  on conflict (theme_id, ordre) do update set
    titre = excluded.titre, description = excluded.description, technologies = excluded.technologies,
    livrables = excluded.livrables, points_forts = excluded.points_forts;
  delete from public.approches a where a.theme_id = v_id and a.ordre > jsonb_array_length(p_fiche -> 'approches');

  delete from public.ressources r where r.theme_id = v_id;
  insert into public.ressources (theme_id, titre, url, type)
  select v_id, btrim(e ->> 'titre'), btrim(e ->> 'url'), (e ->> 'type')::public.type_ressource
  from jsonb_array_elements(p_fiche -> 'ressources') e;

  insert into public.tags (libelle)
  select distinct lower(btrim(l)) from jsonb_array_elements_text(p_fiche -> 'tags') l
  where not exists (select 1 from public.tags g where g.libelle = lower(btrim(l)));
  delete from public.theme_tags tt where tt.theme_id = v_id;
  insert into public.theme_tags (theme_id, tag_id)
  select v_id, g.id from public.tags g
  where g.libelle in (select lower(btrim(l)) from jsonb_array_elements_text(p_fiche -> 'tags') l);

  update public.themes t set
    domaine_id = (p_fiche ->> 'domaine_id')::smallint,
    titre = v_titre,
    slug = v_slug,
    resume = nullif(btrim(p_fiche ->> 'resume'), ''),
    contexte = nullif(btrim(p_fiche ->> 'contexte'), ''),
    problematique = nullif(btrim(p_fiche ->> 'problematique'), ''),
    objectifs = nullif(btrim(p_fiche ->> 'objectifs'), ''),
    niveau = (p_fiche ->> 'niveau')::public.niveau_theme,
    duree_mois = (p_fiche ->> 'duree_mois')::smallint,
    prerequis = nullif(btrim(p_fiche ->> 'prerequis'), ''),
    plan_type = nullif(btrim(p_fiche ->> 'plan_type'), ''),
    pistes_extension = nullif(btrim(p_fiche ->> 'pistes_extension'), '')
  where t.id = v_id;
  return v_id;
end;
$$;

revoke execute on function public.garder_publie_complet() from public, anon, authenticated;
revoke execute on function public.enregistrer_theme(uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_theme(uuid, jsonb) to authenticated, service_role;
