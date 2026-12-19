# Guide de mise en production

Ce guide s'adresse aux ingénieurs qui veulent faire tourner Radio Stock sur l'infrastructure de l'entreprise, avec de vraies données et de vrais utilisateurs. Il part des images Docker déjà construites et scannées par la CI : aucun outil de build n'est nécessaire sur le serveur.

> **Avant d'ouvrir l'application aux utilisateurs**, lire la [checklist de sécurité](#12-checklist-avant-louverture). Certains points (authentification d'entreprise, migrations de schéma, supervision) ne sont pas encore implémentés et doivent être arbitrés par l'équipe qui reprend le projet.

## Sommaire

1. [Ce qui est déployé](#1-ce-qui-est-déployé)
2. [Prérequis](#2-prérequis)
3. [Choisir la version à déployer](#3-choisir-la-version-à-déployer)
4. [Préparer la configuration](#4-préparer-la-configuration)
5. [Démarrer et vérifier](#5-démarrer-et-vérifier)
6. [Créer le premier administrateur](#6-créer-le-premier-administrateur)
7. [Reprendre les données Excel existantes](#7-reprendre-les-données-excel-existantes)
8. [HTTPS et reverse proxy](#8-https-et-reverse-proxy)
9. [Mettre à jour et revenir en arrière](#9-mettre-à-jour-et-revenir-en-arrière)
10. [Sauvegardes et restauration](#10-sauvegardes-et-restauration)
11. [Brancher la CI/CD sur l'outil interne](#11-brancher-la-cicd-sur-loutil-interne)
12. [Checklist avant l'ouverture](#12-checklist-avant-louverture)
13. [Application mobile](#13-application-mobile)
14. [Dépannage](#14-dépannage)

---

## 1. Ce qui est déployé

<p align="center"><img src="assets/architecture.svg" alt="Architecture" width="100%"></p>

| Conteneur | Image | Exposé | Rôle |
| --- | --- | --- | --- |
| `frontend` | `ericsson-radio-stock-frontend:<sha>` | oui, `HTTP_PORT` (8080 par défaut, sur 127.0.0.1) | Nginx : sert l'application React et relaie `/api` vers le backend |
| `backend` | `ericsson-radio-stock-backend:<sha>` | non | API Spring Boot (port 8081 en interne), utilisateur non administrateur |
| `db` | `postgres:16` | non | Base de données, volume `pgdata` |

Fichiers utilisés, tous dans `projet/` :

- [`docker-compose.prod.yml`](../projet/docker-compose.prod.yml) : la définition de production.
- [`.env.prod.example`](../projet/.env.prod.example) : le modèle de configuration.
- [`scripts/schema.sql`](../projet/scripts/schema.sql) : le schéma complet, chargé à la première initialisation.
- [`scripts/init_prod.sql`](../projet/scripts/init_prod.sql) : une région et le premier administrateur, sans compte de démonstration.

## 2. Prérequis

- Un serveur Linux avec Docker Engine et le plugin Docker Compose v2 (`docker compose version`).
- Un accès au registre d'images : `ghcr.io` (images publiques) ou le registre interne, si les images y sont recopiées (étape 3).
- Un nom DNS interne et un reverse proxy ou load balancer HTTPS devant le serveur (étape 8).
- Un emplacement de sauvegarde hors du serveur pour les dumps de la base (étape 10).
- Les validations internes nécessaires pour héberger les données de stock (classification des données, sécurité).

Le dimensionnement (CPU, mémoire, disque) n'a pas été mesuré en charge. Le backend est une application Java : prévoir de la marge mémoire et observer la consommation réelle avec `docker stats` pendant les premières semaines.

## 3. Choisir la version à déployer

Chaque fusion sur `master` publie deux tags : `latest` et le SHA complet du commit. **En production, toujours utiliser le SHA** : on sait exactement ce qui tourne et on peut revenir en arrière.

Trouver le SHA du dernier `master` dont la CI est verte :

```bash
gh run list --branch master --workflow CI --status success --limit 1 --json headSha --jq '.[0].headSha'
```

**Recopier les images dans le registre interne** (recommandé si le serveur n'a pas accès à Internet, ou pour ne pas dépendre de GHCR) :

```bash
export SHA=<sha> INTERNAL=<registre.interne>/radio-stock
```

```bash
for app in backend frontend; do docker pull ghcr.io/bechakhaled1932-coder/ericsson-radio-stock-$app:$SHA && docker tag ghcr.io/bechakhaled1932-coder/ericsson-radio-stock-$app:$SHA $INTERNAL/ericsson-radio-stock-$app:$SHA && docker push $INTERNAL/ericsson-radio-stock-$app:$SHA; done
```

Puis `REGISTRY=<registre.interne>/radio-stock` dans `.env.prod`.

## 4. Préparer la configuration

Sur le serveur, récupérer le dépôt (ou seulement le dossier `projet/`), puis :

```bash
cd projet && cp .env.prod.example .env.prod && chmod 600 .env.prod
```

Générer les secrets et les reporter dans `.env.prod` :

```bash
openssl rand -base64 32   # SPRING_DATASOURCE_PASSWORD
```

```bash
openssl rand -base64 48   # JWT_SECRET (le backend exige du Base64)
```

| Variable | Valeur attendue |
| --- | --- |
| `REGISTRY` | `ghcr.io/bechakhaled1932-coder` ou le registre interne |
| `IMAGE_TAG` | SHA complet choisi à l'étape 3 |
| `SPRING_DATASOURCE_PASSWORD` | Mot de passe aléatoire long |
| `JWT_SECRET` | Clé Base64 d'au moins 48 octets aléatoires |
| `CORS_ALLOWED_ORIGINS` | L'adresse exacte de l'application, par exemple `https://radiostock.<domaine>` |
| `HTTP_BIND`, `HTTP_PORT` | Où Nginx écoute sur le serveur, derrière le reverse proxy (par défaut `127.0.0.1:8080`) |

`.env.prod` contient des secrets : il ne doit jamais être commité (`.env.*` est ignoré par Git, sauf les modèles `*.example`).

## 5. Démarrer et vérifier

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

Au premier démarrage, PostgreSQL crée les tables à partir de `scripts/schema.sql`. **Ce script ne s'exécute que si le volume `pgdata` est vide.**

Vérifications :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod logs backend | grep -e "Started" -e ERROR
```

Le backend est prêt quand ses logs affichent `Started ... in ... seconds`. Les tables doivent être présentes (9 tables métier + 2 tables d'historique d'import) :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec db psql -U postgres -d stock_ericsson -c '\dt'
```

## 6. Créer le premier administrateur

Les comptes se créent depuis l'application, mais seulement par un administrateur : le premier se crée donc en base. Le script crée aussi la région à laquelle il est rattaché. Le mot de passe est saisi au clavier et n'est écrit nulle part.

```bash
read -s ADMIN_PW
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db psql -U postgres -d stock_ericsson -v ON_ERROR_STOP=1 -v region_code=TUN -v region_nom=Tunis -v admin_login=prenom.nom -v admin_email=prenom.nom@example.com -v admin_nom=Nom -v admin_prenom=Prenom -v admin_pw="$ADMIN_PW" < scripts/init_prod.sql
```

Ensuite, depuis la page **Administration** de l'application : créer le dépôt (avec ses coordonnées GPS pour la carte), les sites, puis les comptes des utilisateurs avec leur rôle.

| Rôle | Pour qui |
| --- | --- |
| `ADMIN` | Administration des utilisateurs, dépôts et imports |
| `RESPONSABLE_STOCK` | Gestion du stock du dépôt |
| `SUPPORT_TECHNIQUE` | Suivi et analyse des pannes |
| `TECHNICIEN_TERRAIN` | Déclarations de pannes et remplacements sur site |
| `RESPONSABLE_REGIONAL` | Vue sur sa région |

Les droits exacts de chaque rôle sont définis dans les contrôleurs (`@PreAuthorize`) : les relire avant d'attribuer les rôles.

## 7. Reprendre les données Excel existantes

Depuis **Administration → Import Excel**, un administrateur importe le fichier de suivi (25 Mo maximum, limite fixée côté Nginx et Spring). Le backend lit les feuilles « Good Module », « Faulty Module », « Suivie Retour » et « Feuil1 », crée les types de cartes manquants et les exemplaires, et conserve une copie brute du fichier dans `stock_legacy_snapshot` et `mouvement_legacy`.

Procédure conseillée :

1. Faire une sauvegarde de la base (étape 10).
2. Importer d'abord sur un environnement de recette, avec une copie du vrai fichier.
3. Faire vérifier les quantités par un responsable stock, en comparant avec le fichier Excel.
4. Importer en production, puis refaire la vérification.

En cas d'import à recommencer sur une base de recette, les tables d'historique se vident avec `TRUNCATE stock_legacy_snapshot, mouvement_legacy;`.

## 8. HTTPS et reverse proxy

Le conteneur `frontend` parle en HTTP sur `HTTP_BIND:HTTP_PORT`. Le HTTPS doit être terminé par le reverse proxy ou le load balancer de l'entreprise. Exemple avec Nginx en frontal :

```nginx
server {
    listen 443 ssl;
    server_name radiostock.example.internal;
    ssl_certificate     /etc/ssl/radiostock.crt;
    ssl_certificate_key /etc/ssl/radiostock.key;

    client_max_body_size 25m;   # imports Excel

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

`CORS_ALLOWED_ORIGINS` doit contenir exactement l'adresse HTTPS finale.

## 9. Mettre à jour et revenir en arrière

**Mettre à jour** : choisir le nouveau SHA (étape 3), le mettre dans `IMAGE_TAG`, puis :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod pull && docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

**Revenir en arrière** : remettre l'ancien SHA dans `IMAGE_TAG` et relancer les mêmes commandes.

**Changements de schéma.** Le schéma n'est pas encore géré par un outil de migration : `schema.sql` n'est appliqué qu'à une base vide, et `ddl-auto=validate` fait refuser le démarrage au backend si le code et la base ne correspondent pas. Avant une mise à jour, vérifier si `projet/scripts/` a changé entre les deux versions :

```bash
git diff <ancien_sha> <nouveau_sha> -- projet/scripts/
```

Si oui, sauvegarder, appliquer le script SQL correspondant à la main, puis mettre à jour. Passer à Flyway est la première amélioration recommandée (étape 12).

## 10. Sauvegardes et restauration

Sauvegarde (format compressé de `pg_dump`), à planifier (cron) et à copier hors du serveur :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db pg_dump -U postgres -Fc stock_ericsson > radiostock_$(date +%F_%H%M).dump
```

Restauration (écrase les données actuelles, à faire application arrêtée) :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod stop backend frontend
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db pg_restore -U postgres -d stock_ericsson --clean --if-exists < radiostock_AAAA-MM-JJ_HHMM.dump
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod start backend frontend
```

Une sauvegarde n'est fiable que si sa restauration a été testée : le faire au moins une fois sur un serveur de recette.

Attention : `docker compose down -v` supprime le volume `pgdata`, donc la base.

## 11. Brancher la CI/CD sur l'outil interne

Le pipeline [`ci.yml`](../.github/workflows/ci.yml) n'utilise que des commandes standard ; il se transpose à l'outil d'intégration continue de l'équipe.

<p align="center"><img src="assets/pipeline.svg" alt="Pipeline CI/CD" width="100%"></p>

| Étape | Commandes | À reprendre tel quel ? |
| --- | --- | --- |
| Backend | PostgreSQL de test, `psql -f scripts/schema.sql`, `./mvnw -B verify` | Oui |
| Frontend | `npm ci`, `npm run lint`, `npm run build` | Oui |
| Mobile | `npm ci`, `npx expo-doctor` | Oui |
| Images | `docker compose build` | Oui |
| Secrets | Gitleaks sur tout l'historique | Oui, ou l'outil de scan de secrets interne |
| Vulnérabilités | Trivy : rapport, puis échec sur CRITICAL non justifiée (`.trivyignore`) | Oui, ou le scanner interne |
| Publication | Push des images taguées par SHA | Remplacer GHCR par le registre interne |
| Déploiement | Appel du deploy hook Render | **Remplacer** par la méthode interne : par exemple, sur le serveur, mise à jour de `IMAGE_TAG` puis `docker compose pull && up -d` (étape 9) |

Secrets à déclarer dans l'outil : `JWT_SECRET` (tests et build), les identifiants du registre, et ceux du déploiement. Garder la règle actuelle : publication et déploiement uniquement depuis `master`, après succès de tous les contrôles, et `master` protégée (fusion par merge request uniquement).

## 12. Checklist avant l'ouverture

| Point | État actuel | Action recommandée |
| --- | --- | --- |
| HTTPS | Assuré par le proxy de l'entreprise | Étape 8 |
| Secrets | Variables d'environnement, rien dans le code | Secrets générés aléatoirement, `.env.prod` en `chmod 600` |
| Comptes de démonstration | Absents si `init_prod.sql` est utilisé | Ne jamais lancer `demo_data.sql` en production |
| Authentification d'entreprise | **Non implémentée** : comptes locaux, mots de passe BCrypt | Brancher le SSO de l'entreprise (OIDC / SAML via Spring Security) si la politique interne l'exige |
| Durée des jetons | 7 jours (le commentaire de `JwtService` indique 10 heures, à corriger) | Choisir une durée conforme à la politique interne |
| Stockage du jeton | `localStorage` du navigateur | À valider avec la sécurité ; le SSO règle souvent ce point |
| Migrations de schéma | **Scripts SQL manuels** | Introduire Flyway |
| Supervision | **Aucun endpoint de santé** | Ajouter Spring Boot Actuator (`/actuator/health`) et le brancher sur la supervision interne |
| Sauvegardes | À mettre en place | Étape 10, avec un test de restauration |
| Vulnérabilités acceptées | 2 CVE de `spring-webmvc`, exceptions qui expirent le 30/06/2027 | Migrer vers Spring Boot 4 / Spring Framework 7 avant cette date |
| Exposition réseau | Seul Nginx est publié, sur 127.0.0.1 par défaut | Garder la base et l'API hors du réseau public |
| Journaux | Rotation configurée (5 fichiers de 10 Mo par conteneur) | Les envoyer vers la centralisation de logs interne si elle existe |
| Avertissement au démarrage | Spring affiche « Using generated security password » | Sans effet sur l'authentification JWT ; à supprimer en déclarant un `UserDetailsService` |

## 13. Application mobile

L'application Expo lit l'adresse de l'API dans `EXPO_PUBLIC_API_URL` (par exemple `https://radiostock.<domaine>/api`). Aujourd'hui, elle est utilisée en développement avec Expo Go ; elle n'est **pas encore empaquetée**. Pour la distribuer aux techniciens :

1. Fixer `EXPO_PUBLIC_API_URL` sur l'adresse HTTPS de production.
2. Construire une application installable (APK ou IPA) avec EAS Build, ou en local avec `npx expo prebuild` puis les outils Android et iOS.
3. La distribuer par l'outil de gestion des appareils de l'entreprise (MDM), si l'entreprise en a un.

## 14. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le backend s'arrête au démarrage avec une erreur de schéma | La base ne correspond pas au code (`ddl-auto=validate`) | Vérifier que `schema.sql` a été appliqué ; appliquer les scripts modifiés entre les versions (étape 9) |
| Tables absentes alors que `schema.sql` a changé | Le volume `pgdata` existait déjà : le script d'initialisation n'est pas relancé | Appliquer le script avec `psql` |
| Erreur au démarrage sur `jwt.secret` | `JWT_SECRET` n'est pas du Base64 valide | Le régénérer avec `openssl rand -base64 48` |
| Erreur CORS dans le navigateur | `CORS_ALLOWED_ORIGINS` différent de l'adresse ouverte | Mettre l'adresse exacte, schéma inclus, sans `/` final |
| Page « Whitelabel Error Page » 403 sur l'adresse du backend | Comportement normal : seules les routes `/api/...` existent | Passer par l'application web |
| Import Excel refusé (413) | Fichier de plus de 25 Mo, ou limite plus basse sur le proxy de l'entreprise | Monter `client_max_body_size` sur le proxy |
| Import Excel en erreur 500 | Tables d'historique absentes (base créée avec un ancien schéma) | Appliquer `scripts/legacy_tables.sql` |
| Connexion impossible pour tous | `JWT_SECRET` modifié (anciens jetons invalides) ou base restaurée | Se reconnecter ; vérifier les comptes en base |

Logs d'un service :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail 200 backend
```
