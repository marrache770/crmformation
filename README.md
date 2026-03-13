# Application de formation - Mode Kiosque iPad

Application web responsive pour la formation de candidats sur iPad en mode kiosque, avec un dashboard RH pour la gestion des candidats, modules et progression.

## Stack technique

- **Frontend** : React 19, Vite 8, Tailwind CSS, React Router, TanStack Query
- **Backend** : Supabase (Auth, PostgreSQL, Edge Functions)
- **Vidéos** : Cloudflare Stream
- **PWA** : Mode standalone pour iPad

## Installation

```bash
npm install
cp .env.example .env
# Éditer .env avec vos clés Supabase et Cloudflare
```

## Configuration Supabase

1. Créer un projet Supabase
2. Exécuter les migrations : `supabase db push` ou exécuter manuellement le SQL dans `supabase/migrations/20240312000001_init.sql`
3. Configurer Auth : Email/Password activé, URL de redirection pour reset password
4. Créer les Edge Functions et configurer les secrets :
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_API_TOKEN`

## Configuration Cloudflare Stream

1. Créer un compte Cloudflare et activer Stream
2. Activer `requireSignedURLs` sur les vidéos uploadées
3. Récupérer Account ID et API Token dans le dashboard Cloudflare

## Lancement

```bash
npm run dev
```

Production :

```bash
npm run build
npm run preview
```

## Usage iPad mode kiosque

1. Déployer l'application (Vercel, Netlify, etc.)
2. Sur l'iPad : Safari → Partager → Sur l'écran d'accueil (PWA)
3. Activer le mode **Guided Access** (Réglages > Accessibilité > Guided Access) pour verrouiller l'app

## Accès

- **Admin RH** : `/admin/login` — inscription et connexion
- **Candidat** : `/` — entrée du code unique généré pour chaque candidat

## Structure

```
src/
├── components/     # UI réutilisable
├── contexts/       # Auth, Candidat
├── lib/            # Supabase, API
├── pages/
│   ├── admin/      # Dashboard RH
│   └── candidat/   # Code, Modules, ModuleView
└── types/
supabase/
├── migrations/     # Schéma DB
└── functions/      # Edge Functions
```
