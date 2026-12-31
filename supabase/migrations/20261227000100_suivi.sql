-- MémoKit · migration 6 : suivi des comptes et de l'activité (lot L7)
-- L'e-mail vit dans auth.users, fermé à l'API : ces fonctions le lisent (SECURITY DEFINER) après avoir vérifié le rôle.

-- CU-17 : comptes, filtrés par recherche et par état, 12 par page. Renvoie aussi le nombre de comptes de chaque état.
create or replace function public.lister_utilisateurs(
  p_recherche text default '', p_etat text default null, p_page int default 1, p_par_page int default 12
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_recherche text := lower(public.f_unaccent(btrim(coalesce(p_recherche, ''))));
  v_resultat jsonb;
begin
  if not public.est_admin() then
    raise exception 'ACCES_REFUSE' using errcode = '42501';
  end if;

  with comptes as (
    select p.id, p.prenom, p.nom, u.email, p.role, p.etablissement, p.filiere, p.ville, p.cree_le,
           case when p.statut = 'suspendu' then 'suspendu'
                when u.email_confirmed_at is null then 'non_verifie'
                else 'actif' end as etat
    from public.profils p
    join auth.users u on u.id = p.id
    where v_recherche = ''
       or position(v_recherche in lower(public.f_unaccent(concat_ws(' ', p.prenom, p.nom, p.prenom, u.email)))) > 0
  ),
  lignes as (
    select c.*, (select count(*) from public.telechargements x where x.utilisateur_id = c.id) as nb_telechargements
    from comptes c
    where p_etat is null or c.etat = p_etat
    order by c.cree_le desc, c.id
    limit p_par_page offset (greatest(p_page, 1) - 1) * p_par_page
  )
  select jsonb_build_object(
    'etats', (select coalesce(jsonb_object_agg(e.etat, e.nb), '{}') from (select c.etat, count(*) as nb from comptes c group by c.etat) e),
    'lignes', (select coalesce(jsonb_agg(to_jsonb(l) order by l.cree_le desc, l.id), '[]') from lignes l)
  ) into v_resultat;
  return v_resultat;
end;
$$;

-- RG-14 : suspend ou réactive un compte étudiant. Un admin ne se gère que par SQL, comme son rôle (RG-16) :
-- personne ne peut donc fermer le back-office depuis le back-office.
create or replace function public.changer_statut_compte(p_utilisateur uuid, p_statut public.statut_compte)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'ACCES_REFUSE' using errcode = '42501';
  end if;
  update public.profils set statut = p_statut where id = p_utilisateur and role = 'etudiant';
  if not found then
    raise exception 'COMPTE_PROTEGE' using errcode = 'P0001';
  end if;
end;
$$;

-- CU-18 : activité depuis p_debut, découpée par p_pas (jour, semaine ou mois), comparée à la période de même durée
-- qui la précède. Les comptes admin sont exclus : leurs essais fausseraient les chiffres. L'activité d'un compte
-- supprimé, gardée anonyme (RG-15), est comptée.
create or replace function public.statistiques(p_debut date, p_pas interval)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_avant date := p_debut - (current_date + 1 - p_debut);
  v_resultat jsonb;
begin
  if not public.est_admin() then
    raise exception 'ACCES_REFUSE' using errcode = '42501';
  end if;

  with actes as (
    select 'vues' as genre, c.vue_le as quand, c.theme_id
    from public.consultations c
    left join public.profils p on p.id = c.utilisateur_id
    where c.vue_le >= v_avant and p.role is distinct from 'admin'
    union all
    select 'telechargements', x.telecharge_le, d.theme_id
    from public.telechargements x
    left join public.profils p on p.id = x.utilisateur_id
    left join public.documents d on d.id = x.document_id
    where x.telecharge_le >= v_avant and p.role is distinct from 'admin'
    union all
    select 'favoris', f.ajoute_le, f.theme_id
    from public.favoris f
    join public.profils p on p.id = f.utilisateur_id
    where f.ajoute_le >= v_avant and p.role <> 'admin'
    union all
    select 'inscriptions', p.cree_le, null
    from public.profils p
    where p.cree_le >= v_avant and p.role <> 'admin'
  ),
  tranches as (
    select g::date as debut, (g + p_pas)::date as fin
    from generate_series(p_debut::timestamp, current_date::timestamp, p_pas) g
  ),
  serie as (
    select t.debut,
           count(*) filter (where a.genre = 'inscriptions') as inscriptions,
           count(*) filter (where a.genre = 'vues') as vues,
           count(*) filter (where a.genre = 'telechargements') as telechargements
    from tranches t
    left join actes a on a.quand >= t.debut and a.quand < t.fin
    group by t.debut
  ),
  populaires as (
    select th.id, th.titre, d.nom as domaine,
           count(*) filter (where a.genre = 'vues') as vues,
           count(*) filter (where a.genre = 'telechargements') as telechargements,
           count(*) filter (where a.genre = 'favoris') as favoris
    from actes a
    join public.themes th on th.id = a.theme_id
    join public.domaines d on d.id = th.domaine_id
    where a.quand >= p_debut
    group by th.id, d.nom
    order by telechargements desc, vues desc, favoris desc, th.titre
    limit 10
  )
  select jsonb_build_object(
    'etudiants', (select count(*) from public.profils p where p.role = 'etudiant'),
    'signalements_ouverts', (select count(*) from public.signalements s where s.statut = 'ouvert'),
    'avant', (select jsonb_build_object(
                'inscriptions', count(*) filter (where a.genre = 'inscriptions'),
                'vues', count(*) filter (where a.genre = 'vues'),
                'telechargements', count(*) filter (where a.genre = 'telechargements'))
              from actes a where a.quand < p_debut),
    'serie', (select jsonb_agg(to_jsonb(s) order by s.debut) from serie s),
    'themes', (select coalesce(jsonb_agg(to_jsonb(p) order by p.telechargements desc, p.vues desc, p.favoris desc, p.titre), '[]') from populaires p)
  ) into v_resultat;
  return v_resultat;
end;
$$;

revoke execute on function
  public.lister_utilisateurs(text, text, int, int),
  public.changer_statut_compte(uuid, public.statut_compte),
  public.statistiques(date, interval)
from public, anon;
grant execute on function
  public.lister_utilisateurs(text, text, int, int),
  public.changer_statut_compte(uuid, public.statut_compte),
  public.statistiques(date, interval)
to authenticated, service_role;
