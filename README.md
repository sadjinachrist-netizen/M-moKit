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

## Authentification

Réglages à faire dans Supabase, menu **Authentication** :

1. **Sign In / Providers** : autoriser les inscriptions, garder la confirmation de l'e-mail.
2. **URL Configuration** : ajouter `http://localhost:3000/auth/callback**` et l'adresse de production équivalente.
3. **Emails** : lien valable 24 h, et un serveur SMTP (Brevo ou Resend). Sans lui, Supabase n'envoie les e-mails qu'aux membres du projet.
4. **Google** (facultatif) : créer un identifiant OAuth dans la console Google, l'activer dans Supabase, puis mettre `NEXT_PUBLIC_CONNEXION_GOOGLE=true`.

## Tests

```bash
npm test            # règles de gestion et base de données (PostgreSQL embarqué)
npm run test:e2e    # parcours complets dans Chrome, sur la version de production et une base locale (aucun compte réel)
```

## Base de données

Le schéma est versionné dans `supabase/migrations` (types, tables, RLS, fonctions, déclencheurs) et les données de démonstration dans `supabase/seed.sql`.

```bash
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
- [x] L2 · Base de données
- [x] L3 · Authentification
- [x] L4 · Catalogue
- [ ] L5 · Espace étudiant
- [ ] L6 · Back-office contenu
- [ ] L7 · Back-office suivi
- [ ] L8 · Finitions et lancement
