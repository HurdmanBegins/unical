# UniCal

Aggregateur de calendriers unifie. Visualisez vos calendriers Mailcow (CalDAV), Google Calendar et Microsoft Outlook sur une seule interface.

## Fonctionnalites

- **Multi-providers** : CalDAV (Mailcow, Nextcloud, SOGo...), Google Calendar (OAuth2), Microsoft Outlook (OAuth2)
- **CRUD complet** : creation, modification, suppression d'evenements avec ecriture vers le provider distant
- **Mode lecture seule** : configurable par calendrier pour empecher les modifications accidentelles
- **Drag & drop** : deplacement et redimensionnement d'evenements directement sur le calendrier
- **Vues multiples** : mois, semaine, jour
- **Notifications push** : rappels navigateur via Web Push (VAPID)
- **Dark mode**
- **Responsive** : sidebar en drawer sur mobile
- **Sync automatique** : CRON toutes les 15 minutes + sync manuelle
- **Securise** : credentials chiffres AES-256-GCM, mots de passe hashes bcrypt, JWT httpOnly

## Stack technique

| Couche | Technologie |
|---|---|
| Framework | Nuxt 3 + Nitro |
| Base de donnees | SQLite (better-sqlite3) + Drizzle ORM |
| Auth | JWT + bcryptjs |
| CSS | TailwindCSS 3 |
| Calendrier UI | FullCalendar 6 (Vue 3) |
| CalDAV | tsdav |
| Google Calendar | googleapis |
| Microsoft Graph | @azure/msal-node + @microsoft/microsoft-graph-client |
| Push | web-push (VAPID) |
| Chiffrement | AES-256-GCM (Node.js crypto) |

## Installation

### Pre-requis

- Node.js 20+
- npm

### Developpement

```bash
# Cloner le projet
git clone <repo-url>
cd calendar

# Installer les dependances
npm install

# Configurer l'environnement
cp .env.example .env
# Editer .env avec vos valeurs (voir section Configuration)

# Lancer en dev
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

### Docker

```bash
# Configurer l'environnement
cp .env.example .env
# Editer .env

# Build et lancer
docker compose up -d
```

Les donnees (base SQLite) sont persistees dans un volume Docker `unical-data`.

## Configuration

Toutes les variables d'environnement utilisent le prefixe `NUXT_` pour l'override runtime de Nuxt 3.

### Variables obligatoires

| Variable | Description | Generation |
|---|---|---|
| `NUXT_JWT_SECRET` | Cle de signature JWT | `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `NUXT_ENCRYPTION_KEY` | Cle AES-256 pour chiffrer les credentials (64 chars hex) | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

### Variables optionnelles (OAuth)

| Variable | Description |
|---|---|
| `NUXT_GOOGLE_CLIENT_ID` | Client ID Google OAuth2 |
| `NUXT_GOOGLE_CLIENT_SECRET` | Client Secret Google OAuth2 |
| `NUXT_MICROSOFT_CLIENT_ID` | Client ID Azure AD |
| `NUXT_MICROSOFT_CLIENT_SECRET` | Client Secret Azure AD |
| `NUXT_MICROSOFT_TENANT_ID` | Tenant Azure AD (`common` par defaut) |

### Variables push notifications

| Variable | Description |
|---|---|
| `NUXT_VAPID_PUBLIC_KEY` | Cle publique VAPID |
| `NUXT_VAPID_PRIVATE_KEY` | Cle privee VAPID |
| `NUXT_VAPID_EMAIL` | Email contact VAPID |
| `NUXT_PUBLIC_VAPID_PUBLIC_KEY` | Cle publique VAPID (cote client) |

Generer les cles VAPID : `npx web-push generate-vapid-keys`

### Configuration OAuth Google

1. [Google Cloud Console](https://console.cloud.google.com) > API et services > Identifiants
2. Creer un ID client OAuth 2.0 (Application Web)
3. URI de redirection : `http://localhost:3000/api/oauth/google/callback`
4. Activer l'API Google Calendar dans la bibliotheque

### Configuration OAuth Microsoft

1. [Azure Portal](https://portal.azure.com) > Microsoft Entra ID > Inscriptions d'applications
2. Nouvelle inscription, type "Comptes dans un annuaire organisationnel et comptes personnels"
3. URI de redirection Web : `http://localhost:3000/api/oauth/microsoft/callback`
4. Certificats et secrets > Nouveau secret client
5. Autorisations API > Microsoft Graph > `Calendars.ReadWrite`, `User.Read`, `offline_access`

## Architecture

```
calendar/
├── app/                          # Frontend (srcDir)
│   ├── assets/css/main.css       # Tailwind + styles globaux
│   ├── layouts/
│   │   ├── default.vue           # Layout principal (sidebar + topbar)
│   │   └── auth.vue              # Layout login/register (centre)
│   ├── pages/
│   │   ├── index.vue             # Redirect -> /calendar
│   │   ├── login.vue
│   │   ├── register.vue
│   │   ├── calendar.vue          # Vue calendrier principale
│   │   └── settings.vue          # Gestion des comptes
│   ├── components/
│   │   ├── calendar/
│   │   │   ├── CalendarView.vue      # Wrapper FullCalendar
│   │   │   ├── CalendarSidebar.vue   # Liste calendriers + toggles
│   │   │   ├── CalendarToolbar.vue   # Navigation + switch vue
│   │   │   ├── EventDetail.vue       # Modal detail evenement
│   │   │   └── EventFormModal.vue    # Formulaire creation/edition
│   │   ├── settings/
│   │   │   ├── AccountList.vue       # Comptes configures
│   │   │   ├── AccountForm.vue       # Ajout compte
│   │   │   └── CalendarConfigItem.vue # Toggle visibilite/couleur/lecture seule
│   │   └── notifications/
│   │       ├── NotificationBell.vue
│   │       └── NotificationPanel.vue
│   ├── composables/
│   │   ├── useAuth.ts
│   │   ├── useCalendars.ts
│   │   ├── useEvents.ts
│   │   ├── useNotifications.ts
│   │   └── useDarkMode.ts
│   └── middleware/
│       └── auth.ts               # Route guard client
│
├── server/                       # Backend (serverDir)
│   ├── database/
│   │   ├── schema.ts             # Schema Drizzle (6 tables)
│   │   └── index.ts              # Connexion SQLite + auto-migration
│   ├── providers/
│   │   ├── caldav.ts             # Client CalDAV (tsdav) + CRUD
│   │   ├── google.ts             # Client Google Calendar API + CRUD
│   │   └── microsoft.ts          # Client Microsoft Graph + CRUD
│   ├── utils/
│   │   ├── auth.ts               # JWT sign/verify + bcrypt
│   │   ├── crypto.ts             # AES-256-GCM encrypt/decrypt
│   │   └── calendar-sync.ts      # Logique de synchronisation
│   ├── api/
│   │   ├── auth/                 # register, login, logout, me
│   │   ├── accounts/             # CRUD comptes + calendriers
│   │   ├── calendars/            # PATCH visibilite/couleur/readOnly
│   │   ├── events/               # GET, POST, PATCH, DELETE
│   │   ├── oauth/google/         # authorize + callback
│   │   ├── oauth/microsoft/      # authorize + callback
│   │   ├── notifications/        # subscribe, settings, history
│   │   └── sync/                 # trigger sync manuelle
│   ├── plugins/
│   │   └── cron.ts               # Sync periodique + check notifications
│   └── middleware/
│       └── redirect-root.ts
│
├── public/
│   └── sw.js                     # Service worker push
├── Dockerfile
├── docker-compose.yml
├── nuxt.config.ts
├── tailwind.config.ts
└── .env.example
```

## Schema base de donnees

| Table | Description |
|---|---|
| `users` | Comptes utilisateur (email, password hash, display name) |
| `accounts` | Comptes calendrier connectes (provider, credentials chiffres) |
| `calendars` | Calendriers distants (nom, couleur, visible, readOnly, syncToken) |
| `events_cache` | Cache local des evenements (titre, dates, lieu, description) |
| `push_subscriptions` | Abonnements push navigateur |
| `notification_settings` | Reglages rappels (par calendrier ou global) |

## API

### Authentification

| Methode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Inscription |
| POST | `/api/auth/login` | Connexion (retourne JWT en cookie httpOnly) |
| POST | `/api/auth/logout` | Deconnexion |
| GET | `/api/auth/me` | Utilisateur courant |

### Comptes

| Methode | Route | Description |
|---|---|---|
| GET | `/api/accounts` | Lister les comptes |
| POST | `/api/accounts` | Ajouter un compte CalDAV |
| DELETE | `/api/accounts/:id` | Supprimer un compte |
| GET | `/api/accounts/:id/calendars` | Calendriers d'un compte |

### Evenements

| Methode | Route | Description |
|---|---|---|
| GET | `/api/events?start=...&end=...` | Evenements par plage de dates |
| POST | `/api/events` | Creer un evenement (ecriture provider) |
| PATCH | `/api/events/:id` | Modifier un evenement |
| DELETE | `/api/events/:id` | Supprimer un evenement |

### Calendriers

| Methode | Route | Description |
|---|---|---|
| PATCH | `/api/calendars/:id` | Modifier visibilite, couleur, lecture seule |

### OAuth

| Methode | Route | Description |
|---|---|---|
| GET | `/api/oauth/google/authorize` | Demarrer OAuth Google |
| GET | `/api/oauth/google/callback` | Callback Google |
| GET | `/api/oauth/microsoft/authorize` | Demarrer OAuth Microsoft |
| GET | `/api/oauth/microsoft/callback` | Callback Microsoft |

### Notifications & Sync

| Methode | Route | Description |
|---|---|---|
| POST | `/api/notifications/subscribe` | Enregistrer push subscription |
| PATCH | `/api/notifications/settings` | Reglages rappels |
| GET | `/api/notifications/history` | Historique |
| POST | `/api/sync/trigger` | Sync manuelle de tous les comptes |

## Securite

- **Mots de passe** : hashes bcrypt (cost factor 12)
- **JWT** : signe HS256, cookie httpOnly/SameSite=Strict, expiration 7 jours
- **Credentials stockes** : chiffres AES-256-GCM, cle dans `NUXT_ENCRYPTION_KEY`
- **Tokens OAuth** : chiffres de la meme maniere
- **Ownership** : chaque requete verifie la chaine evenement -> calendrier -> compte -> utilisateur

## Licence

Projet personnel.
