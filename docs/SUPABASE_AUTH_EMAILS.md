# Configuration des emails d'authentification Supabase

Pour que les emails de confirmation et mot de passe oublié fonctionnent, configurez Supabase :

## 1. Redirect URLs (obligatoire)

Dans **Supabase Dashboard** → **Authentication** → **URL Configuration** → **Redirect URLs**, ajoutez :

- `http://localhost:5173/admin` (dev local)
- `http://localhost:5173/admin/reset-password`
- `https://votre-domaine.com/admin` (production)
- `https://votre-domaine.com/admin/reset-password`

## 2. Site URL

Définissez le **Site URL** sur l’URL principale de votre app (ex. `https://votre-domaine.com` en prod, `http://localhost:5173` en dev).

## 3. Email Templates (optionnel)

Dans **Authentication** → **Email Templates**, vous pouvez personnaliser :

- **Confirm signup** : email de confirmation d’inscription
- **Reset password** : email de réinitialisation mot de passe

Variables disponibles : `{{ .Email }}`, `{{ .Token }}`, `{{ .RedirectTo }}`, `{{ .SiteURL }}`.

## 4. SMTP (production)

Par défaut Supabase utilise son propre SMTP (limité). Pour la production, configurez un **Custom SMTP** dans **Project Settings** → **Auth** → **SMTP** (ex. Resend, SendGrid, etc.).
