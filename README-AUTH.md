# NETERO — Authentification (README)

Documentation de l'authentification mise en place : **email/mot de passe**, **Google**, **GitHub**, **déconnexion**, **mot de passe oublié** et **redirections dashboard/admin**.

Stack : **Supabase Auth** + **@supabase/ssr** + **Next.js 16 App Router** (Route Handlers + `proxy.ts`).

---

## 1. Où mettre chaque chose

```text
netero/
├─ supabase/
│  └─ migrations/
│     ├─ 0001_auth_profiles.sql        ← SQL à exécuter dans Supabase → SQL Editor
│     ├─ 0002_user_data.sql             ← projets, préférences, permissions, avatars
│     └─ 0003_fix_profile_protection.sql ← permet le changement de rôle depuis SQL Editor
│
├─ src/
│  ├─ proxy.ts                         ← Proxy Next 16 (remplace middleware.ts)
│  │                                      → rafraîchit la session + redirige dashboard/admin
│  ├─ lib/
│  │  ├─ auth.ts                       ← getCurrentUser / getCurrentProfile / requireUser / requireAdmin
│  │  ├─ auth-errors.ts                ← traduction des erreurs Supabase en français
│  │  ├─ redirects.ts                  ← validation des URLs + cookie netero_oauth_next
│  │  ├─ site-url.ts                   ← origine de redirection fiable (NEXT_PUBLIC_SITE_URL)
│  │  ├─ data/
│  │  │  └─ user.ts                    ← getUserProjects()
│  │  ├─ format.ts                     ← helpers d'affichage (nom, date, plan…)
│  │  ├─ validation/
│  │  │  ├─ auth.ts                    ← schémas Zod (login, register, reset…)
│  │  │  └─ user.ts                    ← schémas profil/projet/préférences/permissions
│  │  └─ supabase/
│  │     ├─ client.ts                  ← client navigateur (formulaires, OAuth)
│  │     ├─ server.ts                  ← client serveur (cookies async)
│  │     └─ proxy.ts                   ← updateSession() appelé par src/proxy.ts
│  │
│  ├─ app/
│  │  ├─ auth/
│  │  │  └─ callback/route.ts          ← callback OAuth Google/GitHub + confirmation email
│  │  ├─ api/
│  │  │  └─ auth/
│  │  │     ├─ register/route.ts       ← POST inscription email
│  │  │     ├─ login/route.ts          ← POST connexion email
│  │  │     ├─ logout/route.ts         ← POST déconnexion
│  │  │     ├─ me/route.ts             ← GET user + profil courant
│  │  │     ├─ forgot-password/route.ts← POST demande de réinitialisation
│  │  │     └─ reset-password/route.ts ← POST nouveau mot de passe
│  │  ├─ (auth)/
│  │  │  ├─ connexion/page.tsx         ← page connexion (lit ?error=oauth)
│  │  │  ├─ inscription/page.tsx
│  │  │  ├─ mot-de-passe-oublie/page.tsx
│  │  │  └─ reinitialisation/page.tsx  ← cible du lien reçu par email
│  │  ├─ (dashboard)/
│  │  │  ├─ layout.tsx                 ← profil courant → DashboardShell
│  │  │  ├─ dashboard/actions.ts       ← Server Actions profil/projets/préférences/permissions
│  │  │  ├─ dashboard/page.tsx         ← stats + projets réels
│  │  │  ├─ dashboard/projets/page.tsx ← gestion CRUD des projets
│  │  │  ├─ dashboard/compte/page.tsx  ← profil, avatar, sécurité
│  │  │  └─ dashboard/parametres/page.tsx ← préférences + droits
│  │  └─ ...
│  │
│  └─ components/
│     ├─ dashboard/
│     │  ├─ Avatar.tsx                 ← avatar ou initiales
│     │  ├─ ProfileForms.tsx           ← AvatarUpload / ProfileForm / SecurityForm
│     │  ├─ ProjectsManager.tsx        ← création/édition/suppression projets
│     │  ├─ PreferencesForm.tsx        ← thème/langue/densité/notifications
│     │  └─ ui.tsx                     ← PageHeader / Panel / StatTile…
│     ├─ admin/
│     │  └─ PermissionsManager.tsx     ← droits voir/modifier/ajouter par utilisateur
│     └─ auth/
│        ├─ LoginForm.tsx              ← appelle POST /api/auth/login
│        ├─ RegisterForm.tsx           ← appelle POST /api/auth/register
│        ├─ SocialButtons.tsx          ← Supabase OAuth Google / GitHub
│        ├─ ForgotPasswordForm.tsx
│        ├─ ResetPasswordForm.tsx
│        └─ LogoutButton.tsx           ← appelle POST /api/auth/logout
│
└─ README-AUTH.md                      ← ce fichier
```

Intégrations déjà faites :

- `src/components/dashboard/DashboardShell.tsx` → bouton **Déconnexion** = `LogoutButton`
- `src/components/admin/AdminShell.tsx` → bouton **Déconnexion** = `LogoutButton`
- `src/app/(auth)/connexion/page.tsx` → `export const instant = false` (nécessaire avec `cacheComponents` car la page lit `searchParams`)

---

## 2. Base de données

Fichiers : **`0001_auth_profiles.sql`**, **`0002_user_data.sql`** puis **`0003_fix_profile_protection.sql`**.

À exécuter dans **Supabase → SQL Editor** (ou `supabase db push` si la CLI est configurée), dans cet ordre.

Ce que le script crée :

| Objet | Rôle |
|---|---|
| `public.profiles` | Profil applicatif lié à `auth.users` (nom, avatar, plan, rôle, crédits…) |
| `handle_new_user()` + trigger | Crée automatiquement le profil à l'inscription (email, Google, GitHub) |
| `handle_user_email_update()` + trigger | Synchronise `profiles.email` si l'email change |
| `is_admin()` | Helper RLS pour identifier un admin sans récursion |
| `protect_profile_columns()` + trigger | Empêche un utilisateur de changer lui-même son rôle/plan/statut/crédits |
| Policies RLS | Chacun lit/modifie son profil ; un admin lit/modifie tout |

Le second script (`0002_user_data.sql`) ajoute :

| Objet | Rôle |
|---|---|
| `profiles.preferences` / `profiles.permissions` | Préférences utilisateur et droits (`view`, `edit`, `add`) pilotés par l'admin |
| `protect_profile_columns()` | Étend la protection pour empêcher un utilisateur de modifier ses propres permissions |
| `public.projects` + RLS | Projets personnels avec création/lecture/modification/suppression par propriétaire |
| Bucket Storage `avatars` + policies | Photos de profil lisibles publiquement, modifiables uniquement par leur propriétaire |

> Ne pas créer de table `users` : Supabase gère déjà `auth.users`. `profiles` la complète avec `id → auth.users(id) on delete cascade`.

Pour passer un compte admin (à faire manuellement) :

```sql
update public.profiles set role = 'admin' where email = 'vous@exemple.com';
```

> Si la requête semble réussir mais que le rôle reste `user`, c'est le trigger `protect_profile_columns()` : dans le SQL Editor, `auth.uid()` vaut `NULL`, donc `is_admin()` est `false` et le rôle est réinitialisé. La migration **`0003_fix_profile_protection.sql`** corrige cela (la protection ne s'applique que lorsqu'un utilisateur authentifié est présent).

---

## 3. Les APIs

| Méthode | Route | Body | Réponse succès |
|---|---|---|---|
| `POST` | `/api/auth/register` | `{ fullName, email, password }` | `{ redirectTo: "/dashboard" }` ou `{ requiresEmailConfirmation: true }` |
| `POST` | `/api/auth/login` | `{ email, password }` | `{ redirectTo: "/dashboard" }` |
| `POST` | `/api/auth/logout` | — | `{ redirectTo: "/" }` |
| `GET` | `/api/auth/me` | — | `{ user: { id, email, providers }, profile }` |
| `POST` | `/api/auth/forgot-password` | `{ email }` | `{ message }` |
| `POST` | `/api/auth/reset-password` | `{ password }` | `{ redirectTo: "/dashboard" }` |
| `GET` | `/auth/callback` | query `code` / `token_hash` + `type` + `next` | Redirection 302 |

### Google / GitHub

Il n'y a **pas d'API maison** pour Google/GitHub : `SocialButtons.tsx` appelle directement :

```ts
supabase.auth.signInWithOAuth({
  provider: "google", // ou "github"
  options: { redirectTo: `${origin}/auth/callback` },
});
```

La destination souhaitée est stockée séparément dans le cookie `netero_oauth_next` (10 minutes, `SameSite=Lax`). Le provider redirige vers Supabase, puis Supabase redirige vers `/auth/callback?code=...` **sans query string**. Le callback échange le code, copie les cookies de session Supabase sur la réponse de redirection, lit le cookie OAuth puis redirige vers le dashboard.

> **Important** : ne pas remettre `?next=...` dans `redirectTo`. C'est une cause fréquente de refus par Supabase (URL non autorisée) et de retour vers la **Site URL** (landing) au lieu du callback. La whitelist doit contenir l'URL exacte `/auth/callback` dans chaque environnement.

---

## 4. Flux et redirections

### Connexion email

1. `LoginForm` → `POST /api/auth/login`
2. La session est écrite dans les cookies (httpOnly) par `@supabase/ssr`
3. Le client fait `router.replace(redirectTo)` + `router.refresh()`
4. Le proxy laisse passer `/dashboard`

### Inscription email

1. `RegisterForm` → `POST /api/auth/register`
2. `signUp()` avec `data.full_name` → le trigger SQL crée `profiles`
3. Si la confirmation email est **désactivée** → session immédiate → `/dashboard`
4. Si elle est **activée** → message « vérifiez votre email », puis le lien email passe par `/auth/callback` qui redirige vers `/dashboard`

### Redirections automatiques (proxy)

| Situation | Résultat |
|---|---|
| `/dashboard/**` sans session | → `/connexion?redirect=<url demandée>` |
| `/admin/**` sans session | → `/connexion?redirect=/admin` |
| `/connexion` ou `/inscription` avec session | → `/dashboard` |
| `/admin/**` avec session mais rôle ≠ `admin` | → `/dashboard` |
| Après login/inscription | → `/dashboard` (ou `?redirect=` si présent et valide) |
| Après déconnexion | → `/` |
| Erreur OAuth / callback | → `/connexion?error=oauth` |

La protection réelle des données reste assurée par la **RLS** dans Postgres, pas uniquement par le proxy.

### Mot de passe oublié

1. `/mot-de-passe-oublie` → `POST /api/auth/forgot-password`
2. La route appelle `resetPasswordForEmail` avec `redirectTo` = `<site>/auth/callback` **sans query string** (une URL avec `?next=...` n'est pas dans la liste blanche → retour sur la Site URL / landing). La destination `/reinitialisation` est mémorisée dans le cookie `netero_oauth_next`.
3. L'email arrive, Supabase vérifie le token puis redirige vers `/auth/callback` (`?code=...` en PKCE, ou `?token_hash=...&type=recovery` avec le template dédié)
4. Le callback échange le code ou vérifie le `token_hash`, puis détecte le mode « recovery » (paramètre `type`, destination `next`, ou claim `amr` = `recovery` du JWT) et redirige vers `/reinitialisation`
5. `ResetPasswordForm` → `POST /api/auth/reset-password` (`updateUser`) → redirection vers `/dashboard`
6. Filet de sécurité : si Supabase renvoie sur la racine (`/`) avec `?code=` ou `?token_hash=` (URL de redirection non autorisée), le proxy relaie automatiquement vers `/auth/callback`

> Pour un lien qui fonctionne même ouvert sur un autre navigateur/appareil (PKCE dépend du cookie `code_verifier` du navigateur d'origine), privilégier le template email `token_hash` décrit en section 5.

---

## 5. Configuration Supabase

Dans le dashboard Supabase du projet :

### Providers

- **Authentication → Sign In / Providers → Email** : activé
- **Google** :
  - Client ID / Client Secret depuis Google Cloud Console
  - Authorized redirect URI : `https://<project-ref>.supabase.co/auth/v1/callback`
- **GitHub** :
  - OAuth App (Client ID / Secret)
  - Authorization callback URL : `https://<project-ref>.supabase.co/auth/v1/callback`

### URL Configuration

- **Site URL** : `https://neteroproject.vercel.app`
- **Redirect URLs** — ajouter explicitement les URL de callback, puis les wildcards pour les liens email :
  - `http://localhost:3000/auth/callback`
  - `https://neteroproject.vercel.app/auth/callback`
  - `http://localhost:3000/**`
  - `https://neteroproject.vercel.app/**`
  - Optionnel pour les previews Vercel : `https://*-<team-slug>.vercel.app/auth/callback` et `https://*-<team-slug>.vercel.app/**`

> Les wildcards couvrent les liens email qui contiennent encore `?next=...` (`/reinitialisation`, etc.). Les URL exactes `/auth/callback` garantissent le flux OAuth Google/GitHub sans query string. Sans ces entrées, Supabase renvoie l'utilisateur vers la **Site URL** (la page d'accueil) au lieu du callback.

> **Lien de confirmation qui pointe vers `localhost`** : Supabase utilise la **Site URL** dès que `redirectTo`/`emailRedirectTo` n'est pas dans la liste blanche. Pour que les emails de confirmation et de réinitialisation pointent vers la production : mettre **Site URL** = `https://neteroproject.vercel.app`, ajouter `https://neteroproject.vercel.app/auth/callback` aux Redirect URLs, et définir `NEXT_PUBLIC_SITE_URL=https://neteroproject.vercel.app` dans les variables Vercel (Production). Le lien reflète l'environnement où l'inscription a été faite : en local il pointe vers `http://localhost:3000`, en production vers le domaine Vercel.

### Email Templates

Le lien de confirmation / réinitialisation doit passer par le callback. Avec le template par défaut, `redirectTo` est respecté. Sinon, utiliser :

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/dashboard">
  Confirmer mon email
</a>
```

Pour la réinitialisation :

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reinitialisation">
  Réinitialiser mon mot de passe
</a>
```

Le callback gère **les deux formats** (`code` PKCE et `token_hash` + `type`).

---

## 6. Variables d'environnement

Déjà présentes dans `.env` :

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Optionnel (serveur uniquement, jamais préfixé `NEXT_PUBLIC_`) :

```env
SUPABASE_SERVICE_ROLE_KEY=...   # pour de futures routes admin
NEXT_PUBLIC_SITE_URL=https://neteroproject.vercel.app
```

`NEXT_PUBLIC_SITE_URL` est optionnel : s'il est absent, l'app utilise automatiquement l'origine de la requête. Le définir dans Vercel évite toute ambiguïté entre domaine principal et URL de preview.

---

## 6 bis. Déploiement Vercel

1. Dans **Vercel → Project → Settings → Environment Variables**, ajouter pour **Production** (et Preview si besoin) :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = `https://neteroproject.vercel.app`
2. Pousser le code sur `main` : Vercel redéploie automatiquement.
3. Vérifier que Supabase → URL Configuration contient bien `https://neteroproject.vercel.app/**`.
4. Se déconnecter puis se reconnecter sur le site en production pour tester.

> Tant que le code n'est pas poussé sur GitHub, Vercel continue d'exécuter l'ancienne version (celle avec « Connexion simulée avec succès »).

---

## 7. Tester en local

```bash
npm run dev
```

Checklist :

- [ ] Exécuter `0001_auth_profiles.sql`, puis `0002_user_data.sql`, puis `0003_fix_profile_protection.sql` dans le SQL Editor
- [ ] Vérifier que l'email est activé dans Supabase
- [ ] Tester `/inscription` → un profil doit apparaître dans `public.profiles`
- [ ] Tester `/connexion` → redirection vers `/dashboard`
- [ ] Ouvrir `/dashboard` sans être connecté → redirection vers `/connexion?redirect=/dashboard`
- [ ] Ouvrir `/connexion` une fois connecté → redirection vers `/dashboard`
- [ ] Tester Google et GitHub (après configuration des providers) : retour attendu sur `/dashboard`, pas sur `/`
- [ ] Vérifier que la sidebar affiche le vrai profil (plus de « Alexandre Dupont » codé en dur)
- [ ] `/dashboard/projets` : créer, modifier et supprimer un projet réel
- [ ] `/dashboard/compte` : modifier profil, email/mot de passe et avatar
- [ ] `/dashboard/parametres` : enregistrer les préférences et lire ses droits
- [ ] `/admin/utilisateurs/<id>` : modifier les droits `view` / `edit` / `add` d'un profil
- [ ] Tester « Mot de passe oublié » → email → `/reinitialisation`
- [ ] Tester Déconnexion depuis le dashboard et depuis `/admin`
- [ ] Créer un admin via SQL, tester `/admin` ; avec un compte non-admin, vérifier la redirection vers `/dashboard`
- [ ] **Production** : se connecter sur `https://neteroproject.vercel.app`, vérifier l'absence de « Connexion simulée », l'inscription, le lien email et la redirection vers `/dashboard`

Vérifications de code :

```bash
npx tsc --noEmit
npm run lint
npm run build
```

### Éviter le « Trop de tentatives » (rate limit email) en phase de test

Le message vient de Supabase : son service email intégré est limité (environ **2 emails/heure et par projet**) et ce quota est partagé par toutes les inscriptions, confirmations et réinitialisations. Supprimer un utilisateur de test ne le réinitialise pas.

En phase de test, trois solutions :

1. **Le plus simple — désactiver la confirmation email** : Supabase → **Authentication → Sign In / Providers → Email** → décocher **Confirm email**. L’inscription crée la session immédiatement (`signUp` renvoie `data.session`) : plus aucun email n’est envoyé, donc plus de rate limit. À réactiver avant la mise en production.
2. **Créer les comptes de test à la main** : Supabase → **Authentication → Users → Add user** en cochant **Auto Confirm User**.
3. **Augmenter la limite** : Supabase → **Authentication → Rate Limits** (relever la limite email) et/ou configurer un **SMTP custom** (Resend, Postmark, Brevo…) qui supprime la limite du service intégré.

> L’application ne peut pas contourner ce plafond : il est appliqué par Supabase avant l’envoi de l’email. Pour tester sans friction, l’option 1 est recommandée.

---

## 8. Points d'attention

- **`cacheComponents` est activé** : toute page qui lit `cookies()`, `headers()` ou `searchParams` doit être dans un `<Suspense>` ou porter `export const instant = false`. C'est le cas de `/connexion`, du layout `(dashboard)`, des pages dashboard et de la fiche admin.
- **Session côté serveur** : toujours utiliser `supabase.auth.getUser()` / `getClaims()` (jamais `getSession()` seul) pour vérifier l'identité.
- **Admin** : le refus d'accès non-admin est fait dans le proxy, mais toute future API admin sensible doit refaire le contrôle (`requireAdmin()` ou service role + vérification explicite).
- **RLS** : le rôle, le plan, les crédits **et les permissions** sont protégés par trigger. Les modifier depuis le client est sans effet.
- **Server Actions** : toutes les mutations du workspace revérifient la session Supabase et les droits via `can()` / `requireAdmin()`. Ne pas exposer de client Supabase avec service role côté navigateur.
- **Emails Supabase** : le quota d'emails du plan gratuit est limité ; utiliser un SMTP custom en production.
- **Prochaines étapes possibles** : page de gestion des sessions, 2FA, suppression de compte, APIs admin avec `SUPABASE_SERVICE_ROLE_KEY`.
