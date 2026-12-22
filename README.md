# MémoKit

Plateforme web de thèmes de mémoire pour les étudiants de Licence 3 informatique au Togo : catalogue de thèmes par domaine, fiches détaillées avec plusieurs approches, documents modèles en PDF.

Projet personnel de **SADJINA Christ**. Spécifications complètes dans `../Documentations` (cahier des charges, cahier d'analyse, cahier de conception).

## Stack

- Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui
- Supabase : PostgreSQL avec RLS, Auth (e-mail et Google), Storage privé
- Hébergement Vercel, automatisation GitHub Actions

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés Supabase
npm run dev
```

Le site est alors disponible sur http://localhost:3000.

## Base de données

Le schéma est versionné dans `supabase/migrations` (types, tables, RLS, fonctions, déclencheurs) et les données de démonstration dans `supabase/seed.sql`.

```bash
npm test                                   # rejoue migrations + seed sur un PostgreSQL embarqué (PGlite) et teste les règles de gestion
npx supabase login                         # une seule fois
npx supabase link --project-ref rzyddmsmoxjanacsxrat
npx supabase db push --remote --include-seed --dry-run   # aperçu
npx supabase db push --remote --include-seed             # application sur Supabase
```

Après le premier déploiement, donner le rôle administrateur à son compte depuis l'éditeur SQL de Supabase :

```sql
update public.profils set role = 'admin'
where id = (select id from auth.users where email = 'votre-adresse@exemple.com');
```

## Organisation

| Dossier | Contenu |
| --- | --- |
| `app/(public)` | Pages publiques (accueil, domaines) |
| `app/(auth)` | Connexion, inscription, mot de passe oublié |
| `app/(etudiant)` | Tableau de bord, catalogue, fiche thème, favoris, profil |
| `app/admin` | Back-office |
| `components/ui` | Composants shadcn/ui |
| `components/memokit` | Composants propres à MémoKit |
| `lib/supabase` | Clients Supabase (navigateur, serveur, service) |
| `lib/actions`, `lib/queries`, `lib/validation` | Écritures, lectures, schémas Zod |
| `supabase/migrations` | Schéma SQL versionné |
| `tests` | Tests Vitest et Playwright |

## Avancement

- [x] L1 · Socle : projet, charte graphique, structure
- [x] L2 · Base de données (25 tests)
- [ ] L3 · Authentification
- [ ] L4 · Catalogue
- [ ] L5 · Espace étudiant
- [ ] L6 · Back-office contenu
- [ ] L7 · Back-office suivi
- [ ] L8 · Finitions et lancement
