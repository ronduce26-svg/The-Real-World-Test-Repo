# Plan d'implémentation : backend et espaces Beaulieu Gestion Locative

Statut : **phase 1 terminée** (19 décembre 2026, voir le bilan en section 11). Phases 2 à 7 : à faire. Issue de suivi : #6 ; phase 1 : #9.

Ce document décrit comment ajouter au site démo (`beaulieu-demo/`) un backend Supabase, des comptes, des sessions réservables, un espace client et un espace admin. Il sert de référence pour toutes les phases. Toute décision qui le contredit passe d'abord par une mise à jour de ce fichier.

---

## 0. Résumé

- **Ce qu'on construit** : un portail où un propriétaire réserve son audit gratuit ou un rendez-vous, où un futur locataire réserve une visite de logement, et où l'équipe Beaulieu gère ces sessions, leurs disponibilités, les réservations et les comptes.
- **Une "session"** recouvre deux cas, gérés par le même modèle : les **rendez-vous propriétaires** (audit, consultation) et les **visites de logements** (futurs locataires). Ce qui les distingue est le **type de session**.
- **Stack** : le Next.js 16 existant + Supabase (Postgres avec RLS, Auth, Storage, Edge Functions, pg_cron) + shadcn/ui + Tailwind 4. Pas de paiement en ligne.
- **Durée estimée** : 7 phases, environ 22 à 30 jours de développement pour une personne avec un agent IA.

---

## 1. Décisions et hypothèses

| # | Décision | Pourquoi |
|---|---|---|
| D1 | Le site reste un seul projet Next.js dans `beaulieu-demo/`. Le backend vit dans `beaulieu-demo/supabase/` (migrations, fonctions, tests). | Un seul déploiement, un seul dépôt de code. |
| D2 | Un seul modèle "session" pour les audits et les visites, différencié par `session_types.audience` (`owner` ou `tenant`). | Le calendrier, les places, l'annulation et l'historique sont identiques. Deux modèles doubleraient le travail. |
| D3 | Une **session** est une offre (titre, prix, lieu, places). Ses **créneaux** (occurrences datées) sont générés à partir de règles de disponibilité et d'exceptions. On réserve un créneau, pas une session. | C'est la seule façon de gérer "active du 1er au 30 juin" comme "en continu" avec le même code. |
| D4 | Réserver exige un compte. L'inscription se fait dans le parcours de réservation, sans quitter la page. | Le brief impose le passage `user` à `client` à la première réservation. |
| D5 | Le rôle et le statut du compte vivent dans `profiles`, sont copiés dans le JWT par un Auth Hook, et toutes les règles RLS lisent le JWT. | Évite une requête par vérification et garde les règles simples. |

> **État au 19 décembre 2026 (D5).** L'Auth Hook n'est pas encore en place (#15). En attendant, les règles RLS appellent `private.current_app_role()`, `private.is_admin()` et `private.is_staff()`, qui lisent `profiles` (comptes actifs seulement). Le comportement est correct, seul le coût d'une lecture par vérification reste. Quand le hook arrive, seules ces trois fonctions changent.
>
> **D5 révisée avec #15.** Le hook est en place (`public.custom_access_token_hook`) : il ajoute `app_role` et `account_status` au jeton et refuse le jeton d'un compte banni ou suspendu. Le proxy lit ces claims, sans requête. En revanche, **les règles RLS continuent de lire `profiles`**, contrairement au texte d'origine de D5 : un claim reste valide jusqu'à l'expiration du jeton (1 h), donc un admin rétrogradé ou banni garderait ses droits d'écriture pendant ce temps. Lire `profiles` coûte une lecture par clé primaire par requête, négligeable à notre volume, et la révocation est immédiate. Les pages serveur relisent aussi `profiles`. Conséquence : après une promotion, la personne doit se reconnecter pour entrer dans `/admin`.
| D6 | Fuseau `America/Toronto`, langue `fr-CA`, monnaie CAD. Les dates sont stockées en `timestamptz` (UTC) et affichées en heure locale. | Marché québécois. |
| D7 | Région Supabase `ca-central-1`. | Loi 25 : garder les données personnelles au Canada. Ce choix est figé dès la création des tables. |
| D8 | Emails transactionnels par Resend (SMTP de Supabase Auth + envoi depuis une Edge Function). | Le service email intégré de Supabase est limité à quelques messages par heure. |
| D9 | Pas de paiement en ligne. Les prix sont affichés et enregistrés sur la réservation (instantané), sans encaissement. | Demande explicite. Stripe est listé en amélioration (section 12). |
| D10 | Code réutilisable : la branche `feature/4-rental-saas` du repo `Ducev1` contient déjà une phase "auth, profils, rôles, RLS, avatar" fonctionnelle. La phase 1 commence par la reprendre et l'adapter plutôt que la réécrire. | Plusieurs jours de travail déjà faits et testés. |
| D11 | (Ajoutée en phase 1) Toutes les tables du plan sont créées dès la phase 1, avec leur RLS et leurs tests. Les phases 2 à 6 n'ajoutent que les fonctions, pages et tâches. | Décision du 18 décembre 2026 (`PHASE_1_AUTH_PROFILES.md`) : le schéma complet est testé une fois, tôt. |
| D12 | (Ajoutée en phase 1) Après connexion : `/espace` pour `user` et `client`, `/admin` pour `staff` et `admin`. Le menu de compte (photo ou initiales) propose Tableau de bord, Profil et Se déconnecter. | Une seule entrée vers son espace, quel que soit le rôle. |

Hypothèses à confirmer (non bloquantes pour la phase 1) :
- H1. Les audits se font par téléphone, en visio ou sur place. Les visites se font toujours à l'adresse du logement.
- H2. Une visite peut être collective (plusieurs personnes sur le même créneau). Un audit est individuel (1 place).
- H3. Les sessions sont gratuites au départ, mais le prix doit pouvoir être renseigné.

---

## 2. Rôles et cycle de vie des comptes

### Rôles (`profiles.role`)

| Rôle | Qui | Accès |
|---|---|---|
| `user` | Inscrit, aucune réservation encore | Son profil, le catalogue, le parcours de réservation |
| `client` | A fait au moins une réservation confirmée | Tout ce que `user` a, plus l'espace client (`/espace`) |
| `staff` | Employé Beaulieu (proposition) | Espace admin sans les paramètres, les rôles ni les bannissements |
| `admin` | Direction Beaulieu | Tout |

`staff` est une proposition : Marcus ne sera pas toujours seul, et donner l'accès complet à chaque employé est un risque. Si tu n'en veux pas, on le retire sans impact sur le reste.

### Statuts (`profiles.account_status`)

| Statut | Effet |
|---|---|
| `active` | Normal |
| `rejected` | Compte refusé par un admin. Peut se connecter et voir son profil, ne peut plus réserver. Les réservations futures sont annulées. |
| `suspended` | Temporaire, avec date de fin optionnelle. Ne peut plus se connecter. |
| `banned` | Définitif. Ne peut plus se connecter, ni se réinscrire avec le même courriel. |

Chaque changement de statut exige une raison écrite, enregistrée dans l'historique.

### Transitions

```
inscription ──> user ──(1re réservation confirmée)──> client
                  │                                     │
                  └──── admin : rejeter / suspendre / bannir ────┘
admin : promouvoir en staff ou admin (admin seulement)
```

- Le passage `user` vers `client` est fait par la base (trigger sur `bookings`), jamais par le navigateur.
- Si toutes les réservations d'un client sont annulées, il **reste** `client`. Le rôle reflète "a déjà été client", plus simple à expliquer et à filtrer. Le nombre de réservations actives est un indicateur séparé.
- Le premier admin est créé à la main (SQL), une seule fois.
- Un admin ne peut pas se retirer son propre rôle admin ni se bannir (contrôle en base).

---

## 3. Modèle de données

Conventions : clés `uuid`, colonnes `created_at` et `updated_at` sur chaque table, enums Postgres pour les statuts, montants en cents (`integer`), dates en `timestamptz`. Le schéma `public` ne contient que ce que les règles RLS protègent. Les fonctions sensibles vivent dans `private`.

### 3.1 Identité

**`profiles`** (1 ligne par utilisateur Supabase)
`id` (= `auth.users.id`), `email`, `first_name`, `last_name`, `phone`, `avatar_path`, `role`, `account_status`, `status_reason`, `status_until`, `audience` (`owner`, `tenant` ou les deux, déduit des réservations), `units_owned` (propriétaires, facultatif), `marketing_consent`, `consent_at`, `last_login_at`, `deleted_at`.

Créée en phase 1 (migration `20261218000001`). Ajouts : `avatar_path` doit pointer dans le dossier de l'utilisateur (`20261218000006`) ; `consent_at` et `marketing_consent` sont remplis à l'inscription (`20261218000005`). La page `/compte` n'affiche encore que nom, prénom, téléphone, courriel et photo : les autres champs sont l'objet de #38.

**`admin_notes`** : notes internes sur un utilisateur (`user_id`, `author_id`, `body`). Jamais visibles par l'utilisateur.

### 3.2 Biens (minimal, pour les visites)

**`properties`** : `slug`, `name`, `address_line`, `city`, `postal_code`, `notes`, `is_active`.
**`units`** : `property_id`, `label` (ex. "4½ au 2e"), `rooms`, `rent_cents`, `available_from`, `status` (`available`, `rented`, `off_market`), `description`.
**`unit_photos`** : `unit_id`, `storage_path`, `position`.

Assez pour qu'une visite pointe vers un logement précis avec son adresse. La gestion locative complète (baux, loyers) n'est pas dans ce plan.

### 3.3 Sessions

**`session_types`**
`slug`, `name` (ex. "Audit gratuit", "Visite de logement"), `audience` (`owner`, `tenant`), `description`, `default_duration_min`, `default_max_slots`, `default_price_cents`, `default_location_mode`, `color` (pour le calendrier), `requires_approval` (bool : la réservation part en attente de confirmation par l'équipe), `is_active`, `position`.

**`sessions`** (l'offre)
- Base : `slug`, `session_type_id`, `title`, `summary`, `description` (markdown), `cover_path`, `status` (`draft`, `published`, `paused`, `archived`)
- Capacité : `max_slots` (places par créneau), `min_slots` (facultatif : en dessous, le créneau peut être annulé), `max_bookings_per_user` (par défaut 1 réservation active)
- Prix : `price_cents`, `currency` (`CAD`), `pricing_note` (ex. "Gratuit, sans engagement")
- Lieu : `location_mode` (`on_site`, `phone`, `video`), `property_id` ou `unit_id` (visites), `location_label`, `address`, `video_url` (envoyé seulement après confirmation). *Phase 1 : `video_url` n'est pas créé sur `sessions`, car une colonne de cette table est lisible par le public. Son emplacement sera décidé en phase 3.*
- Période : `active_from` (date), `active_until` (date, vide = en continu)
- Règles de réservation : `booking_opens_hours_before` (fenêtre max, ex. 720 h = 30 jours), `booking_closes_hours_before` (délai min, ex. 12 h), `cancel_deadline_hours` (le client ne peut plus annuler lui-même après)
- Annulation de la session entière : `cancelled_at`, `cancelled_by`, `cancel_reason`
- `created_by`, `updated_by`

**`availability_rules`** (récurrence)
`session_id`, `weekday` (0-6), `start_time`, `end_time`, `slot_duration_min`, `slot_interval_min` (pause entre créneaux), `valid_from`, `valid_until` (vide = suit la session).
Exemple : "mardi et jeudi, 18 h à 20 h, créneaux de 30 min".

**`availability_exceptions`**
`session_id`, `date`, `kind` (`closed` : journée ou plage fermée ; `extra` : créneau ajouté hors règle ; `capacity` : places différentes ce jour-là), `start_time`, `end_time`, `max_slots`, `reason`.

**`session_occurrences`** (les créneaux réels)
`session_id`, `starts_at`, `ends_at`, `max_slots` (copié de la session, modifiable), `booked_count` (tenu à jour par trigger), `status` (`scheduled`, `full`, `cancelled`, `completed`), `cancelled_at`, `cancelled_by`, `cancel_reason`, `source` (`rule`, `exception`, `manual`).
Contrainte : unicité (`session_id`, `starts_at`).

Génération : une fonction SQL `generate_occurrences(session_id, from, to)` crée les créneaux à partir des règles moins les exceptions. Elle tourne chaque nuit (pg_cron) sur 60 jours glissants, et immédiatement quand on modifie les règles d'une session. Elle ne supprime jamais un créneau qui a des réservations : elle le signale à l'admin.

### 3.4 Réservations

**`bookings`**
- `reference` (code court lisible, ex. `BL-7K3F9Q`, utilisé dans les URL et les emails)
- `occurrence_id`, `session_id` (dénormalisé pour les filtres), `user_id`
- `seats` (1 par défaut, visites de groupe possibles si autorisé)
- `status` : `pending` (attente de confirmation si le type l'exige), `confirmed`, `cancelled_by_client`, `cancelled_by_admin`, `cancelled_session` (créneau annulé), `attended`, `no_show`
- `price_cents_snapshot`, `currency` (prix au moment de la réservation)
- `answers` (jsonb : réponses au mini-questionnaire, ex. nombre d'unités, revenu, date d'emménagement)
- `client_note`, `internal_note` (*phase 1 : remplacé par la table `booking_notes`, lisible par l'équipe seulement, pour qu'un client ne puisse jamais lire une note interne*)
- `confirmed_at`, `cancelled_at`, `cancelled_by`, `cancel_reason`, `attended_at`
- `source` (`web`, `admin`)

Règles en base :
- Réserver passe **uniquement** par la fonction `book_occurrence(occurrence_id, seats, answers)`. Elle verrouille la ligne du créneau (`select … for update`), vérifie les places, la fenêtre de réservation, le statut du compte et la limite par utilisateur, puis crée la réservation. Deux personnes ne peuvent pas prendre la dernière place en même temps.
- Annuler passe par `cancel_booking(reference, reason)`, qui applique le délai d'annulation pour un client et rien pour un admin.
- Annuler un créneau (`cancel_occurrence`) annule toutes ses réservations avec le statut `cancelled_session` et prévient chaque personne.
- Un client voit seulement ses propres réservations. Il ne voit jamais `internal_note`.

**`waitlist_entries`** (proposition) : `occurrence_id`, `user_id`, `position`, `notified_at`. Quand une place se libère, le premier de la liste est prévenu par courriel et a 12 h pour réserver.

### 3.5 Historique

Demandé : connexions, sessions, réservations. Proposé en plus : changements de rôle et de statut, actions admin, emails envoyés, paramètres.

| Table | Ce qu'elle enregistre | Comment |
|---|---|---|
| `login_events` | Connexion réussie, échec, déconnexion, réinitialisation de mot de passe : `user_id` ou courriel tenté, `event`, `ip`, `user_agent`, `created_at` | Route serveur appelée après chaque action d'authentification. Les échecs passent aussi par là. |
| `session_events` | Création, modification (avant et après), publication, pause, archivage, annulation, changement de règles ou d'exceptions | Trigger sur `sessions`, `availability_rules`, `availability_exceptions`, `session_occurrences` |
| `booking_events` | Création, confirmation, annulation (qui, pourquoi), présence, absence, changement de créneau | Trigger sur `bookings` |
| `account_events` (proposé) | Changement de rôle ou de statut, avec auteur et raison | Trigger sur `profiles` |
| `admin_audit_log` (proposé) | Toute action d'un admin ou staff sur une donnée d'un autre utilisateur, y compris les consultations de fiches clients | Fonction appelée par les actions serveur admin |
| `email_log` (proposé) | Chaque courriel envoyé : modèle, destinataire, statut, identifiant Resend | Edge Function d'envoi |
| `settings_events` (proposé) | Changement de paramètres | Trigger sur `settings` |

Format commun des tables d'événements : `id`, `entity_id`, `actor_id` (null si système), `action`, `before` (jsonb), `after` (jsonb), `reason`, `created_at`. Elles sont en **ajout seul** : aucune mise à jour ni suppression, même par un admin (révoqué en base).

État phase 1 : toutes ces tables existent (`20261218000004`), en ajout seul, avec leurs triggers. `login_events` est alimentée par `record_login_event` (appelable seulement côté serveur) à chaque connexion, échec et déconnexion. `email_log` attend la phase 5.

Conservation (Loi 25) : historiques de connexion 12 mois, autres historiques 36 mois, puis purge par tâche planifiée. Durées à valider.

### 3.6 Paramètres et notifications

**`settings`** (une ligne par clé) : nom et coordonnées affichés, délais d'annulation par défaut, fenêtre de réservation, rappels (heures avant), courriel de copie interne, textes des courriels, mode maintenance.

**`notifications`** : notifications dans l'interface (`user_id`, `kind`, `title`, `body`, `link`, `read_at`).

### 3.7 Index et contraintes à ne pas oublier

- `session_occurrences (session_id, starts_at)` unique, et index sur `starts_at`
- `bookings (occurrence_id, status)`, `bookings (user_id, status)`, `bookings (reference)` unique
- Contrainte : `booked_count <= max_slots`
- Index partiel : une seule réservation active par (`user_id`, `occurrence_id`)
- `profiles (role)`, `profiles (account_status)`
- Toutes les tables d'événements : index sur (`entity_id`, `created_at desc`)

---

## 4. Sécurité

- **RLS activée sur toutes les tables**, sans exception. Aucune table n'est lisible sans règle explicite.
- Lecture publique (visiteur non connecté) : `session_types`, `sessions` publiées, `session_occurrences` futures non annulées (sans liste des participants), `properties` et `units` actives.
- `user` et `client` : lecture et modification de leur propre `profiles` (sauf `role`, `account_status`, `status_*`, protégés par trigger), lecture de leurs `bookings`, `notifications` et `login_events`.
- `staff` : lecture de tout, écriture sur sessions, créneaux, réservations et notes. Pas d'écriture sur les rôles, statuts de compte ni paramètres.
- `admin` : tout, sauf modifier ou supprimer les historiques.
- Écritures sensibles (réserver, annuler, changer un rôle) : uniquement par fonctions `security definer` avec contrôles internes.
- La clé `service_role` n'est utilisée que dans les Edge Functions et les scripts, jamais dans le navigateur ni dans une variable `NEXT_PUBLIC_`.
- Protection de l'inscription : captcha (Cloudflare Turnstile, intégré à Supabase Auth) et limite de tentatives.
- Tests pgTAP sur chaque règle, dont : un client ne peut pas lire la réservation d'un autre ; un `user` ne peut pas se mettre `admin` ; un compte banni ne peut pas réserver ; deux réservations simultanées sur la dernière place, une seule passe.

État phase 1 : RLS active sur les 22 tables ; protection de `role` et `account_status` par trigger (un admin ne peut pas se rétrograder ni se bannir lui-même) ; 87 tests pgTAP lancés par la CI. Restent à faire : captcha et limite de tentatives (phase 7), protection contre les mots de passe compromis (signalée par le conseiller Supabase, phase 7), tests de réservation concurrente (phase 3, avec `book_occurrence`).

---

## 5. Stockage (Supabase Storage)

| Bucket | Accès | Contenu |
|---|---|---|
| `avatars` | Privé, URL signées | Photo de profil. Visible par son propriétaire et l'équipe. **Créé en phase 1** (`20261218000006`) : dossier `<user id>/`, seul le propriétaire écrit, `staff` et `admin` lisent tout. |
| `session-media` | Public en lecture, écriture admin | Images de couverture des sessions |
| `unit-photos` | Public en lecture, écriture admin | Photos des logements |
| `exports` | Privé | Exports CSV des rapports, supprimés après 7 jours |

Limites : 5 Mo par image, formats JPEG, PNG, WebP. Les noms de fichiers sont générés (`<uuid>.<ext>`), jamais ceux de l'utilisateur.

---

## 6. Edge Functions et tâches planifiées

| Nom | Déclencheur | Rôle |
|---|---|---|
| `send-email` | Appel interne (trigger via `pg_net` ou action serveur) | Envoi par Resend à partir de modèles : bienvenue, réservation reçue, confirmée, annulée, créneau annulé, rappel, place libérée (liste d'attente), compte rejeté ou suspendu |
| `generate-occurrences` | pg_cron chaque nuit | Créneaux sur 60 jours glissants |
| `send-reminders` | pg_cron toutes les 15 min | Rappel 24 h et 2 h avant (paramétrable) |
| `close-past-occurrences` | pg_cron chaque heure | Passe les créneaux passés en `completed`, marque les réservations non pointées pour action admin |
| `purge-history` | pg_cron chaque semaine | Applique les durées de conservation |
| `export-report` | Action admin | Génère un CSV dans `exports` et renvoie une URL signée |
| `auth-custom-claims` | Auth Hook Supabase | Copie `role` et `account_status` dans le JWT, refuse le jeton si `suspended` ou `banned`. **Fait** (#15) en fonction Postgres `public.custom_access_token_hook`, pas en Edge Function : plus simple, testée en pgTAP. À activer à la main sur le projet hébergé (README). |

Chaque email contient un lien vers la page concernée (`/espace/reservations/BL-7K3F9Q`) et un fichier `.ics` pour l'ajouter au calendrier.

---

## 7. Pages et routes

Règle générale : tout ce qui concerne un objet précis a **sa propre page avec un slug ou une référence**. Les modales sont réservées aux confirmations et aux petites modifications d'un ou deux champs (section 8).

### 7.1 Public

| Route | Contenu |
|---|---|
| `/` | Landing actuelle. Le bouton "Audit gratuit" mène au parcours de réservation de l'audit au lieu d'ouvrir la modale. |
| `/contact` | Existante |
| `/rendez-vous` | **Nouveau.** Catalogue des sessions ouvertes aux propriétaires (audits, consultations) |
| `/visites` | **Nouveau.** Logements disponibles et leurs créneaux de visite |
| `/visites/[unitSlug]` | **Nouveau.** Fiche du logement (photos, loyer, adresse approximative) et créneaux |
| `/sessions/[sessionSlug]` | **Nouveau.** Détail d'une session : description, durée, lieu, prix, prochains créneaux |
| `/reserver/[sessionSlug]` | **Nouveau.** Parcours de réservation en 3 étapes sur une page : choisir un créneau, se connecter ou créer un compte (sans quitter la page), répondre aux questions et confirmer |
| `/reserver/confirmation/[reference]` | **Nouveau.** Récapitulatif, ajout au calendrier, lien vers l'espace client |
| `/confidentialite`, `/conditions` | **Nouveau.** Obligatoire avant de collecter des comptes (Loi 25) |

### 7.2 Authentification et compte (tous les connectés)

| Route | Contenu |
|---|---|
| `/inscription` | Prénom, nom, courriel, mot de passe, consentement. Lien magique en option. **Fait** (#17), sauf le lien magique (#18). |
| `/connexion` | Courriel et mot de passe, ou lien magique. **Fait** (#17), sauf le lien magique (#18). |
| `/deconnexion` | Route serveur : déconnecte, enregistre l'événement, redirige vers `/` avec un toast. **Fait** (#17) : redirige vers `/connexion?deconnecte=1`, où le toast s'affiche. |
| `/auth/callback` | (Ajoutée) Route serveur qui valide le lien de confirmation du courriel, ouvre la session et redirige selon le rôle. **Fait** (#17). |
| `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe` | Réinitialisation. *Reportée* (#18). |
| `/verifier-courriel` | Page d'attente après inscription. **Fait** (#17). |
| `/compte` | Profil : identité, téléphone, avatar. **Fait** (#19), pour tous les rôles. Tous les champs du profil : #38. |
| Menu de compte | (Ajouté) Photo ou initiales dans la barre du site et en tête de `/espace`, `/admin`, `/compte` ; entrées Tableau de bord (selon le rôle), Profil, Se déconnecter. **Fait** (#19). |
| `/compte/securite` | Mot de passe, sessions de connexion actives, historique de connexions récentes. *Reportée* (#32) ; les connexions sont déjà enregistrées. |
| `/compte/notifications` | Préférences de courriel |
| `/compte/donnees` | Télécharger ses données, demander la suppression du compte (Loi 25) |

### 7.3 Espace client : `/espace`

| Route | Contenu |
|---|---|
| `/espace` | Tableau de bord : prochaine réservation en grand, réservations à venir, actions rapides (réserver, voir les visites), notifications |
| `/espace/reservations` | Liste filtrable : à venir, passées, annulées |
| `/espace/reservations/[reference]` | Détail : créneau, lieu, instructions, historique de la réservation. Actions : annuler (avec raison, dans le délai), changer de créneau, ajouter au calendrier |
| `/espace/liste-attente` | Places en attente et leur rang |

Un `user` sans réservation qui ouvre `/espace` voit un état vide qui l'oriente vers `/rendez-vous` et `/visites`.

### 7.4 Espace admin : `/admin`

| Route | Contenu |
|---|---|
| `/admin` | Tableau de bord : réservations du jour et de la semaine, taux de remplissage, nouvelles inscriptions, annulations récentes, alertes (créneaux à pointer, réservations en attente de confirmation) |
| `/admin/calendrier` | **Nouveau.** Vue semaine ou mois de tous les créneaux, couleur par type. Cliquer un créneau ouvre sa page. |
| `/admin/sessions` | Liste des sessions, filtres par type, statut, période |
| `/admin/sessions/nouvelle` | Création |
| `/admin/sessions/[slug]` | Fiche : informations, prochains créneaux, réservations, historique |
| `/admin/sessions/[slug]/modifier` | Édition complète |
| `/admin/sessions/[slug]/disponibilites` | Règles récurrentes, période active, exceptions, aperçu des créneaux générés sur 8 semaines |
| `/admin/sessions/[slug]/creneaux/[occurrenceId]` | Un créneau : participants, pointage présent ou absent, annulation du créneau avec raison, ajout manuel d'une réservation |
| `/admin/types-de-session` | Liste et édition des types |
| `/admin/types-de-session/[slug]` | Édition d'un type |
| `/admin/reservations` | Toutes les réservations, filtres (statut, type, période, client), export CSV |
| `/admin/reservations/[reference]` | Détail, changement de statut, note interne, historique |
| `/admin/clients` | Tous les comptes avec filtres par rôle (`user`, `client`, `staff`, `admin`) et statut |
| `/admin/clients/[id]` | Fiche : identité, réservations, connexions, notes internes, historique. Actions : changer le rôle, rejeter, suspendre, bannir, réactiver |
| `/admin/biens` | **Nouveau.** Immeubles et logements pour les visites |
| `/admin/biens/[slug]` | Fiche immeuble, logements, photos |
| `/admin/rapports` | Réservations par période et par type, taux de remplissage, taux d'annulation et d'absence, conversion `user` vers `client`, export CSV |
| `/admin/journal` | **Nouveau.** Historique global filtrable (connexions, actions admin, emails) |
| `/admin/parametres` | Paramètres généraux, règles de réservation par défaut, modèles de courriels, équipe (admin seulement) |

### 7.5 Pages système

`/acces-refuse` (rôle insuffisant), `/compte-suspendu` (avec la date de fin si connue), `/maintenance`, page 404 et page d'erreur à l'image de la marque. **Toutes faites** (#20). `/maintenance` existe mais n'est pas encore branchée sur le paramètre `settings` (phase 6).

### 7.6 Protection des routes

Le middleware (`proxy.ts` sur Next 16) rafraîchit la session Supabase et redirige : non connecté vers `/connexion?next=…`, rôle insuffisant vers `/acces-refuse`, compte suspendu ou banni vers `/compte-suspendu`. Chaque page serveur revérifie le rôle : le middleware n'est pas une sécurité suffisante, la RLS reste la vraie barrière.

**Fait** (#13, #20) : `proxy.ts` couvre `/admin` (staff et admin), `/espace` et `/compte` (tous les connectés) ; `requireProfile` et `requireStaff` revérifient dans les layouts et pages. Le paramètre `next` n'accepte que des chemins internes.

---

## 8. Règles UI et UX

- **Pages, pas modales**, pour tout objet propre à un utilisateur : une réservation, une session, un client, un créneau. Chaque page a une URL partageable.
- **Modales** uniquement pour :
  - les confirmations (annuler une réservation, bannir un compte, archiver une session) : `AlertDialog` shadcn, avec le bouton destructif à droite et un champ "raison" obligatoire quand l'action l'exige ;
  - les petites modifications d'un ou deux champs (renommer, changer le nombre de places d'un créneau, ajouter une note) : `Dialog`.
- **Toasts** : `sonner` (via shadcn), position `top-left`, durée 4 s, 3 visibles au maximum. Succès en neutre avec icône ambre, erreur en rouge `destructive` avec un message qui dit quoi faire. Chaque action serveur renvoie un résultat qui alimente un toast. Jamais de toast pour une erreur de champ de formulaire : elle s'affiche sous le champ.
- **Formulaires** : React Hook Form + Zod, schémas partagés entre client et serveur. Bouton désactivé et indicateur pendant l'envoi.
- **États** : chaque liste a un état vide qui propose l'action suivante, un état de chargement (`Skeleton`) et un état d'erreur.
- **Tableaux admin** : tri, filtres dans l'URL (une vue filtrée se partage), pagination côté serveur à 25 lignes.
- **Dates** : toujours affichées en heure de Montréal, format `mardi 14 janvier, 18 h 30`.
- **Accessibilité** : navigation au clavier, focus visible ambre (déjà dans le CSS), contrastes AA, `prefers-reduced-motion` respecté (déjà dans le CSS).
- **Mobile d'abord** pour l'espace client et le parcours de réservation ; l'admin doit rester utilisable sur tablette.
- **Langue** : français québécois partout (courriel, inscription, « Se connecter »).

---

## 9. Charte graphique

Dérivée de la landing actuelle (`beaulieu-demo/app/globals.css`, `components/site-app.tsx`). Toute nouvelle page la respecte. Aucune couleur en dur dans les composants : uniquement les jetons ci-dessous via les classes Tailwind.

### 9.1 Personnalité

Sérieux, humain, maîtrisé. Une gestion "de nuit" rassurante : fond marine profond, une seule couleur chaude (ambre) qui signale l'action. Pas de fantaisie, pas d'emoji, pas de dégradés multicolores.

### 9.2 Couleurs

| Jeton | Valeur | Usage |
|---|---|---|
| `--background` | `#0b1220` | Fond de page |
| `--card` | `#111c2e` | Cartes, panneaux, modales |
| `--secondary` / `--muted` | `#18263a` | Zones secondaires, lignes alternées de tableaux, champs désactivés |
| `--foreground` | `#f4f7fb` | Texte principal |
| `--muted-foreground` | `#a8b3c3` | Texte secondaire, libellés |
| `--accent` | `#e8a020` | **Seule couleur d'action** : bouton principal, lien actif, focus, élément sélectionné, chiffres clés |
| `--accent-foreground` | `#0b1220` | Texte sur fond ambre |
| `--border` | `rgba(244,247,251,.13)` | Bordures |
| `--destructive` | `#e56b6f` | Erreurs, actions destructives |

À ajouter pour les états de réservation (même logique de jetons) : `--success` `#3fb37f` (confirmée, présent), `--warning` `#e8a020` réutilise l'ambre (en attente), `--info` `#5b9bd5` (passée). Un statut ne se signale jamais par la couleur seule : toujours un libellé.

Règle : **un seul bouton ambre par écran**, celui de l'action principale. Les autres sont `outline` ou `ghost`.

### 9.3 Typographie

- Police unique : **Geist** (`next/font/google`, variable `--font-geist`).
- Titre de page : 36 à 56 px, `font-semibold`, interlignage serré, `tracking-tight`. Le motif signature de la landing est un titre en deux lignes, la seconde en ambre (« Une question? / Marcus est là. ») : à réserver aux pages publiques et aux états vides, pas aux pages admin.
- Surtitre (eyebrow) : 12 px, majuscules, `tracking-[.18em]`, ambre. Un seul par section.
- Texte courant : 16 px, `muted-foreground` pour les descriptions.
- Chiffres clés (dashboards) : 28 à 40 px, `font-semibold`, chiffres tabulaires (`tabular-nums`).

### 9.4 Formes, espaces, effets

- Rayon de base `--radius: .75rem`. Cartes : `rounded-2xl`. Boutons et champs : `rounded-lg`. Pastilles : `rounded-full`.
- Espacement : grille de 4 px, sections publiques espacées de 96 à 128 px, pages applicatives de 32 à 48 px.
- Largeur de contenu : 1200 px pour le public, pleine largeur avec barre latérale de 256 px pour l'admin, 960 px pour l'espace client.
- Effets réservés au public et aux modales : `.glass` (verre dépoli) et `.grid-texture` (quadrillage de fond). Les pages admin restent plates : `bg-card` et bordures.
- Icônes : Lucide, 16 ou 20 px, trait 1,75, en ambre dans les cartes de fonctionnalité, en `muted-foreground` ailleurs.
- Animations : apparition douce (fondu et léger glissement, 0,4 à 0,6 s) sur les pages publiques seulement. Aucune animation sur les tableaux et formulaires admin.

### 9.5 Composants shadcn de référence

Déjà présents : `accordion`, `button`, `dialog`, `input`, `label`, `select`, `tabs`.
À ajouter : `alert-dialog`, `sonner`, `form`, `textarea`, `checkbox`, `switch`, `radio-group`, `calendar`, `popover`, `date-picker` (calendar + popover), `table` (+ `@tanstack/react-table` pour les tableaux admin), `badge`, `avatar`, `dropdown-menu`, `sheet` (menu mobile, filtres), `sidebar` (admin), `breadcrumb`, `skeleton`, `separator`, `tooltip`, `card`, `pagination`, `command` (recherche rapide admin), `chart` (rapports).

Variantes à fixer une fois dans `components/ui/button.tsx` : `default` = ambre, `outline`, `ghost`, `destructive`. Pastilles de statut : un composant `StatusBadge` unique qui mappe chaque statut à son libellé et sa couleur.

### 9.6 Voix

Vouvoiement. Phrases courtes. On dit ce qui se passe et ce qui suit : « Votre visite est confirmée. Vous recevrez un rappel la veille. » Pas de jargon technique, pas de points d'exclamation dans les messages d'erreur.

---

## 10. Structure du code

```
beaulieu-demo/
  app/
    (public)/            landing, contact, rendez-vous, visites, sessions, reserver
    (auth)/              inscription, connexion, mot de passe
    compte/              profil et sécurité
    espace/              espace client
    admin/               espace admin (layout avec sidebar)
    api/                 routes serveur (déconnexion, journal de connexion)
                         phase 1 : pas de dossier api/ ; routes dans deconnexion/ et auth/callback/
  components/
    ui/                  shadcn
    booking/             sélecteur de créneau, récapitulatif
    admin/               tableaux, formulaires de session, calendrier
  lib/
    supabase/            clients serveur, navigateur, middleware
    auth/                garde de rôle, lecture du profil courant
    validation/          schémas Zod partagés
    dates.ts             formatage America/Toronto
  supabase/
    migrations/          SQL numérotées, jamais modifiées une fois appliquées
    functions/           Edge Functions
    tests/               pgTAP
    seed.sql             données de démo
  proxy.ts               middleware Next 16
```

Types TypeScript générés depuis la base (`supabase gen types`) et commités.

État phase 1 : `lib/database.types.ts` généré (`pnpm db:types`). Clients dans `lib/supabase/` (`client`, `server`, `admin`, `proxy`, `env`) ; garde, profil, redirections et historique dans `lib/auth/`. Pas encore de `seed.sql` ni de `functions/` : ils arrivent avec les phases 2 et 5.

---

## 11. Phases

Chaque phase se termine quand : les migrations sont appliquées en environnement de développement, les tests pgTAP de la phase passent, la démo tourne sur les données `seed.sql`, et son critère de sortie est vérifié. Une issue GitHub par phase, découpée en sous-issues (voir `GITHUB_ISSUES_GUIDE.md`).

### Préalables (avant la phase 1)

- [x] Créer le projet Supabase en `ca-central-1` (D7). Fait : `beaulieu-gestion`.
- [ ] Configurer Resend comme SMTP de Supabase Auth (D8) avec un domaine vérifié. **Pas fait** (#11) : il faut un domaine. D'ici là, les inscriptions en production passent par le service intégré de Supabase, limité à quelques courriels par heure.
- [x] Corriger les erreurs TypeScript du site (#4) et réactiver le contrôle des types au build : on ne construit pas un backend sur un build qui ignore les erreurs.
- [x] Mettre en place une CI GitHub Actions : typecheck, lint, build, tests pgTAP. Fait (#12) ; reste à rendre les deux contrôles obligatoires dans la règle de protection de `main` (étape manuelle).

### Phase 1 : socle Supabase, comptes et rôles (4 à 6 jours) : TERMINÉE

**Bilan au 19 décembre 2026.** Faite en 2 jours, PR #28 à #37, selon `PHASE_1_AUTH_PROFILES.md`.

| Livré | Issue, PR |
|---|---|
| Supabase local (CLI, `config.jsonc`, scripts `db:*`) et projet hébergé synchronisé (6 migrations) | #10, #29 |
| Toutes les tables du plan (22), RLS partout, fonctions de rôle, triggers de protection, historiques en ajout seul | #14, #16, #30, #31 |
| Clients Supabase et rafraîchissement de session (`proxy.ts`) | #13, #34 |
| Inscription avec consentement, confirmation du courriel, connexion, déconnexion, journal de connexion | #17, #35 |
| Garde des rôles, `/acces-refuse`, `/compte-suspendu`, `/maintenance`, 404, page d'erreur | #20, #36 |
| `/compte`, photo de profil (bucket `avatars`), menu de compte | #19, #37 |
| CI : typecheck, lint, build, 87 tests pgTAP | #12 |

Critères de sortie de `PHASE_1_AUTH_PROFILES.md` : 1 à 7 vérifiés (Playwright : 10, 20 et 35 contrôles ; pgTAP en CI), le 1 en local seulement tant que Resend manque.

Reste ouvert, sans bloquer la phase 2 :
- #15 Auth Hook (D5). À faire avant la phase 3, quand les règles de réservation multiplient les vérifications de rôle. **Fait le 19 décembre 2026** (voir D5 révisée).
- #21 Tableaux de bord maquettes : `/espace` et `/admin` affichent pour l'instant une page provisoire (nom, rôle, déconnexion). Les vrais tableaux de bord arrivent en phases 3 et 6.
- #22 Premier admin créé à la main et contrôle de sortie formel sur le projet hébergé.
- #38 Tous les champs du profil sur `/compte`.
- Reportés hors phase 1 : #18 réinitialisation du mot de passe et lien magique, #32 page Sécurité (dont l'historique de connexion visible).
- Étapes manuelles : #11 Resend, contrôles CI obligatoires, URL du site et de `/auth/callback` dans Supabase, variables d'environnement Vercel.

Écarts avec le texte d'origine ci-dessous : l'historique de connexion est enregistré mais pas encore visible par l'utilisateur (#32) ; la sidebar admin n'existe pas encore (phase 4) ; pas de page mot de passe (#18).


> **Remplacée par [`PHASE_1_AUTH_PROFILES.md`](PHASE_1_AUTH_PROFILES.md).** Nouvel ordre : toutes les tables, puis inscription et connexion, puis rôles (premier admin créé à la main), puis tableaux de bord maquettes admin et client. Les tables listées dans les phases 2 à 6 sont donc créées dès la phase 1 ; ces phases n'ajoutent plus que les fonctions, les pages et les tâches. Le texte ci-dessous est conservé pour mémoire.

Reprendre ce qui existe dans `Ducev1` (`feature/4-rental-saas`) : migrations `profiles` et avatars, clients Supabase, middleware, pages de connexion. Adapter les rôles (`user`, `client`, `staff`, `admin`) et statuts (`active`, `rejected`, `suspended`, `banned`).
- Tables : `profiles`, `login_events`, `account_events`, `admin_audit_log`, `settings`, `notifications`
- Auth Hook (rôle et statut dans le JWT), triggers de protection des colonnes sensibles
- Pages : inscription, connexion, déconnexion, mot de passe, vérification, `/compte`, `/compte/securite`, pages système
- Toaster en haut à gauche, layout admin vide avec sidebar, layout espace client vide
- **Sortie** : un visiteur s'inscrit, se connecte, voit son historique de connexion ; un admin créé à la main voit `/admin` ; un `user` qui tape `/admin` arrive sur `/acces-refuse` ; un compte banni ne peut plus se connecter.

### Phase 2 : sessions, types et disponibilités (5 à 7 jours)

- Tables : `session_types`, `sessions`, `availability_rules`, `availability_exceptions`, `session_occurrences`, `session_events`, `properties`, `units`, `unit_photos` (*déjà créées en phase 1, D11*)
- Fonction `generate_occurrences` et tâche nocturne
- Pages admin : types de session, sessions (liste, création, fiche, édition), disponibilités avec aperçu, biens
- Pages publiques : `/rendez-vous`, `/visites`, `/visites/[unitSlug]`, `/sessions/[sessionSlug]`
- **Sortie** : l'admin crée "Audit gratuit" (en continu, mardi et jeudi soir) et "Visite du 4½ rue X" (du 1er au 15 du mois), ajoute une journée fermée, et les créneaux publics correspondent exactement.

### Phase 3 : réservations et espace client (5 à 7 jours)

- Tables : `bookings`, `booking_events`, `waitlist_entries` (*déjà créées en phase 1, D11, ainsi que `booking_notes` et le trigger `user` vers `client`*)
- Faire l'Auth Hook (#15) avant d'écrire les fonctions de réservation (*fait*)
- Fonctions `book_occurrence`, `cancel_booking`, `cancel_occurrence` ; trigger `user` vers `client`
- Parcours `/reserver/[sessionSlug]` avec inscription intégrée, page de confirmation
- Espace client : tableau de bord, liste, détail, annulation, changement de créneau, liste d'attente
- Branchement du bouton "Audit gratuit" de la landing sur le parcours
- **Sortie** : un visiteur réserve un audit de bout en bout et devient `client` ; deux réservations simultanées sur la dernière place, une seule passe (test automatisé) ; une annulation hors délai est refusée au client et acceptée pour l'admin.

### Phase 4 : gestion des réservations et des clients côté admin (4 à 5 jours)

- `/admin/calendrier`, `/admin/reservations` et détail, page créneau avec pointage
- `/admin/clients` et fiche : rôle, rejet, suspension, bannissement, réactivation, notes internes
- Annulation d'un créneau avec raison et prévenance des participants
- **Sortie** : l'admin bannit un client qui avait 2 réservations à venir : elles sont annulées, il reçoit un courriel, il ne peut plus se connecter, et tout figure dans l'historique avec la raison.

### Phase 5 : courriels et rappels (2 à 3 jours)

- Edge Functions `send-email`, `send-reminders`, `close-past-occurrences` ; table `email_log` (*déjà créée en phase 1*)
- Prérequis : Resend configuré (#11)
- Modèles de courriels à la charte, fichiers `.ics`
- **Sortie** : chaque événement de la section 6 envoie le bon courriel ; un rappel part 24 h avant ; aucun courriel en double si la tâche tourne deux fois.

### Phase 6 : tableaux de bord, rapports, journal, paramètres (3 à 4 jours)

- `/admin` avec indicateurs réels, `/admin/rapports` avec graphiques et export CSV, `/admin/journal`, `/admin/parametres`
- `/compte/donnees` (export et demande de suppression), `purge-history`
- **Sortie** : les chiffres du tableau de bord correspondent à une requête SQL de contrôle sur les données de démo.

### Phase 7 : durcissement et mise en ligne (2 à 3 jours)

- Revue de toutes les règles RLS, tests d'intrusion simples (un client essaie de lire ou modifier ce qui n'est pas à lui)
- Captcha, limites de tentatives, en-têtes de sécurité, pages légales relues
- Activer la protection contre les mots de passe compromis (Supabase Auth)
- Remplacement des chiffres, témoignages et coordonnées fictifs de la landing par des données réelles
- Sentry pour les erreurs, sauvegardes Supabase activées
- **Sortie** : liste de contrôle de mise en ligne entièrement cochée.

---

## 12. Améliorations proposées (hors périmètre initial)

Par ordre de valeur estimée :

1. **Liste d'attente** (déjà prévue en phase 3) : remplit les créneaux libérés sans travail manuel.
2. **Rappels par SMS** (Twilio ou équivalent) : réduisent fortement les absences aux visites.
3. **Questionnaire de pré-qualification** par type de session : nombre d'unités pour un audit, revenu et date d'emménagement pour une visite. Le champ `answers` est déjà prévu.
4. **Changement de créneau en un clic** depuis le courriel de rappel.
5. **Synchronisation Google Calendar** pour l'équipe.
6. **Politique d'absence** : après 2 absences, réservation soumise à approbation.
7. **Candidature après visite** : le futur locataire dépose son dossier depuis sa réservation.
8. **Stripe** : dépôt ou frais de réservation, remboursement à l'annulation. Le champ `price_cents_snapshot` et les statuts sont prévus pour l'accueillir sans refonte.
9. **Avis après session** : note et commentaire, pour remplacer les avis fictifs de la landing par de vrais.

---

## 13. Risques

| Risque | Conséquence | Parade |
|---|---|---|
| Chiffres et témoignages fictifs sur la landing (« 240+ unités », « 4,9/5 sur 47 avis ») | Problème de crédibilité, voire de publicité trompeuse, dès que de vrais visiteurs arrivent | Les remplacer avant toute mise en ligne (phase 7), ou les retirer |
| Région Supabase mal choisie | Migration complète des données plus tard | Créer le projet en `ca-central-1` avant la phase 1 |
| Courriels qui arrivent en indésirables | Réservations non vues, absences | Domaine vérifié (SPF, DKIM, DMARC) chez Resend dès les préalables |
| Créneaux générés en double ou supprimés avec des réservations | Clients prévenus à tort ou laissés sans place | Unicité en base, génération idempotente, jamais de suppression d'un créneau réservé |
| Inscription obligatoire pour réserver un audit | Moins de demandes d'audit qu'avec l'ancienne modale | Inscription dans le parcours, lien magique, 3 champs seulement ; suivre le taux d'abandon en phase 6 |
| Projet mené par une personne avec des agents IA | Règles de sécurité contournées par commodité | Tests pgTAP obligatoires par phase, revue des règles RLS en phase 7, CI bloquante |

---

## 14. Questions ouvertes

À trancher avant la phase indiquée. Chaque réponse est ajoutée dans ce fichier.

1. (Phase 1) Rôle `staff` : on le garde ? **Réponse : oui.** Il est créé, accède à `/admin`, lit toutes les photos de profil et écrit sur sessions, créneaux et réservations, sans toucher aux rôles, statuts ni paramètres.
2. (Phase 2) Les visites sont-elles collectives ou individuelles ? Combien de places par défaut ?
3. (Phase 2) Les audits se font-ils sur place, par téléphone, en visio, ou au choix du propriétaire ?
4. (Phase 3) Une réservation est-elle confirmée automatiquement, ou faut-il une validation par l'équipe (par type de session) ?
5. (Phase 3) Délai d'annulation par défaut pour un client : 12 h, 24 h ?
6. (Phase 6) Durées de conservation des historiques : 12 et 36 mois conviennent-elles ?
