-- MémoKit · migration 1 : types, tables et index
-- Référence : cahier de conception v1.0, section 4 (modèle de données).

create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------- Types énumérés
create type public.role_utilisateur as enum ('etudiant', 'admin');
create type public.statut_compte as enum ('actif', 'suspendu');
create type public.niveau_theme as enum ('debutant', 'intermediaire', 'avance');
create type public.statut_theme as enum ('brouillon', 'publie', 'depublie');
create type public.type_document as enum ('cahier_des_charges', 'cahier_analyse', 'cahier_conception', 'document_strategique');
create type public.type_ressource as enum ('article', 'documentation', 'dataset', 'tutoriel');
create type public.motif_signalement as enum ('lien_casse', 'erreur', 'autre');
create type public.statut_signalement as enum ('ouvert', 'traite', 'rejete');

-- unaccent() n'est pas IMMUTABLE : cette enveloppe permet de l'utiliser dans une colonne générée.
create or replace function public.f_unaccent(texte text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, texte)
$$;

-- ---------------------------------------------------------------- Comptes
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text not null default '',
  prenom text not null default '',
  role public.role_utilisateur not null default 'etudiant',
  statut public.statut_compte not null default 'actif',
  etablissement text,
  filiere text,
  ville text,
  cree_le timestamptz not null default now()
);

-- ---------------------------------------------------------------- Contenu
create table public.domaines (
  id smallint generated always as identity primary key,
  nom text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  icone text,
  ordre smallint not null default 0
);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  domaine_id smallint not null references public.domaines (id) on delete restrict, -- RG-07, RG-13
  titre text not null check (char_length(titre) between 10 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  resume text,
  contexte text,
  problematique text,
  objectifs text,
  niveau public.niveau_theme,
  duree_mois smallint check (duree_mois between 1 and 12),
  prerequis text,
  plan_type text,
  pistes_extension text,
  statut public.statut_theme not null default 'brouillon',
  publie_le timestamptz,
  recherche tsvector generated always as (
    setweight(to_tsvector('french', public.f_unaccent(coalesce(titre, ''))), 'A')
    || setweight(to_tsvector('french', public.f_unaccent(coalesce(resume, ''))), 'B')
    || setweight(to_tsvector('french', public.f_unaccent(coalesce(problematique, ''))), 'C')
  ) stored,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index themes_recherche_idx on public.themes using gin (recherche);
create index themes_publies_idx on public.themes (domaine_id, publie_le desc) where statut = 'publie';

create table public.approches (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  ordre smallint not null default 1 check (ordre between 1 and 3), -- 3 approches au plus par thème
  titre text not null,
  description text not null default '',
  technologies text[] not null default '{}',
  livrables text not null default '',
  points_forts text not null default '',
  unique (theme_id, ordre)
);

create table public.ressources (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  titre text not null,
  url text not null check (url ~ '^https://'),
  type public.type_ressource not null
);
create index ressources_theme_idx on public.ressources (theme_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  type public.type_document not null,
  titre text not null,
  chemin text not null unique, -- themes/{theme_id}/{type}.pdf dans le compartiment privé « documents »
  taille_ko integer not null check (taille_ko between 1 and 5120), -- RG-10 : 5 Mo au plus
  ajoute_le timestamptz not null default now(),
  unique (theme_id, type) -- RG-11 : un document par type
);

create table public.tags (
  id smallint generated always as identity primary key,
  libelle text not null unique
);

create table public.theme_tags (
  theme_id uuid not null references public.themes (id) on delete cascade,
  tag_id smallint not null references public.tags (id) on delete cascade,
  primary key (theme_id, tag_id)
);
create index theme_tags_tag_idx on public.theme_tags (tag_id);

-- ---------------------------------------------------------------- Activité des étudiants
create table public.favoris (
  utilisateur_id uuid not null references public.profils (id) on delete cascade,
  theme_id uuid not null references public.themes (id) on delete cascade,
  ajoute_le timestamptz not null default now(),
  primary key (utilisateur_id, theme_id) -- RG-12
);
create index favoris_theme_idx on public.favoris (theme_id);

create table public.telechargements (
  id bigint generated always as identity primary key,
  utilisateur_id uuid references public.profils (id) on delete set null, -- RG-15 : gardé anonyme
  document_id uuid references public.documents (id) on delete set null,
  telecharge_le timestamptz not null default now()
);
create index telechargements_quota_idx on public.telechargements (utilisateur_id, telecharge_le);
create index telechargements_document_idx on public.telechargements (document_id);

create table public.consultations (
  id bigint generated always as identity primary key,
  theme_id uuid not null references public.themes (id) on delete cascade,
  utilisateur_id uuid references public.profils (id) on delete set null,
  jour date not null default current_date,
  vue_le timestamptz not null default now(),
  unique (theme_id, utilisateur_id, jour) -- une vue par étudiant, thème et jour
);
create index consultations_theme_idx on public.consultations (theme_id, vue_le);

create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id) on delete cascade,
  utilisateur_id uuid references public.profils (id) on delete set null,
  motif public.motif_signalement not null,
  message text not null default '' check (char_length(message) <= 1000),
  statut public.statut_signalement not null default 'ouvert', -- RG-18
  cree_le timestamptz not null default now(),
  traite_le timestamptz
);
create index signalements_statut_idx on public.signalements (statut, cree_le);

-- ---------------------------------------------------------------- Sécurité
create table public.tentatives_connexion (
  id bigint generated always as identity primary key,
  email text not null,
  reussie boolean not null,
  tentee_le timestamptz not null default now()
);
create index tentatives_email_idx on public.tentatives_connexion (lower(email), tentee_le); -- RG-17
