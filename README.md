<p align="center">
  <img src="docs/assets/banner.svg" alt="Radio Stock — gestion et traçabilité des cartes RADIO" width="100%">
</p>

<p align="center">
  <a href="https://github.com/bechakhaled1932-coder/stage_ericcson/actions/workflows/ci.yml"><img src="https://github.com/bechakhaled1932-coder/stage_ericcson/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <img src="https://img.shields.io/badge/Java-21-blue" alt="Java 21">
  <img src="https://img.shields.io/badge/Spring%20Boot-3.5.16-6db33f" alt="Spring Boot 3.5.16">
  <img src="https://img.shields.io/badge/React-19-61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/PostgreSQL-16-336791" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ed" alt="Docker Compose">
</p>

<p align="center">
  <a href="https://stage-ericcson.vercel.app"><b>Démo en ligne</b></a> ·
  <a href="docs/GUIDE_MISE_EN_PRODUCTION.md"><b>Guide de mise en production</b></a> ·
  <a href="#démarrage-rapide-avec-docker"><b>Démarrage rapide</b></a>
</p>

Plateforme web et mobile qui remplace le suivi Excel du stock de cartes RADIO par une base centralisée, traçable carte par carte (numéro de série, statut, localisation, historique). Projet réalisé pendant un stage d'été chez Ericsson Tunisie (juillet–août 2026), puis industrialisé avec Docker, une intégration continue, des contrôles de sécurité et un déploiement continu.

> [!NOTE]
> La démo tourne sur des offres gratuites, avec une base séparée de celle de travail, alimentée par le fichier Excel de test. Le backend se met en veille après 15 minutes sans requête : le premier chargement peut prendre environ une minute. Les identifiants de démonstration sont communiqués sur demande.

> [!TIP]
> **Vous voulez l'installer dans votre environnement ?** Le [guide de mise en production](docs/GUIDE_MISE_EN_PRODUCTION.md) explique pas à pas comment le déployer à partir des images déjà construites, créer le premier administrateur, reprendre les fichiers Excel, sauvegarder la base et brancher la CI/CD sur l'outil interne.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Stack technique](#stack-technique)
- [Structure du dépôt](#structure-du-dépôt)
- [Démarrage rapide avec Docker](#démarrage-rapide-avec-docker)
- [Développement sans Docker](#développement-sans-docker)
- [Variables d'environnement](#variables-denvironnement)
- [Intégration et déploiement continus](#intégration-et-déploiement-continus)
- [Sécurité](#sécurité)
- [Déploiement en ligne](#déploiement-en-ligne)
- [Mettre en production en entreprise](#mettre-en-production-en-entreprise)
- [Contribuer](#contribuer)
- [Limites connues](#limites-connues)
- [Auteur](#auteur)

## Fonctionnalités

- **Authentification et rôles** : JWT, 5 profils (Administrateur, Responsable stock, Support technique, Technicien terrain, Responsable régional), droits vérifiés côté serveur.
- **Stock** : réception de cartes (à l'unité ou en quantité), création de types de cartes, traçabilité par numéro de série.
- **Pannes** : déclaration et suivi du cycle de vie de la carte (en stock, installée, défectueuse, en réparation, retirée).
- **Remplacements** : ancienne et nouvelle carte, site, technicien.
- **Carte interactive** : dépôts sur la carte de la Tunisie (Leaflet), inventaire au clic.
- **Tableau de bord** : répartition du stock par statut et par dépôt.
- **Import Excel** : reprise des fichiers de suivi existants.
- **Application mobile** (Expo) pour les techniciens : stock, pannes, remplacements, carte.
- Thème clair et sombre, interface responsive.

## Architecture

<p align="center"><img src="docs/assets/architecture.svg" alt="Architecture : clients, Nginx, API Spring Boot, PostgreSQL" width="100%"></p>

Les deux clients appellent la même API REST ; seule l'API accède à la base. Les règles métier ne sont écrites qu'une fois.

**Modèle de données.** Le catalogue (`carte`, un type de carte) est séparé des exemplaires physiques (`carte_instance`, avec numéro de série unique et statut). Chaque mouvement est historisé dans `mouvement`. Le stock affiché n'est jamais un compteur stocké : il est calculé à partir des exemplaires existants.

Tables : `region`, `depot`, `site`, `utilisateur`, `carte`, `carte_instance`, `mouvement`, `panne`, `remplacement`, plus deux tables d'historique d'import (`stock_legacy_snapshot`, `mouvement_legacy`).

**Concurrence.** `carte_instance` a une colonne `version` (verrouillage optimiste) : deux modifications simultanées d'une même carte ne s'écrasent pas.

## Stack technique

| Couche | Technologies |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5.16, Spring Security, Spring Data JPA, JJWT, BCrypt, Apache POI |
| Base de données | PostgreSQL 16 (schéma validé au démarrage : `ddl-auto=validate`) |
| Frontend web | React 19, Vite, React Router, Axios, Leaflet, Recharts |
| Mobile | Expo, React Native, Expo Router |
| Conteneurs | Docker (builds multi-étapes), Docker Compose, Nginx |
| CI/CD | GitHub Actions, GitHub Container Registry, Gitleaks, Trivy |
| Hébergement de la démo | Render (backend, PostgreSQL), Vercel (frontend) |

## Structure du dépôt

<details>
<summary><b>Voir l'arborescence</b></summary>

```
.
├── .github/workflows/ci.yml          # Pipeline CI/CD
├── .trivyignore                      # Exceptions de sécurité justifiées (avec date d'expiration)
├── .gitleaksignore
├── docs/
│   ├── GUIDE_MISE_EN_PRODUCTION.md   # Déploiement en entreprise, pas à pas
│   └── assets/                       # Illustrations du README
└── projet/
    ├── docker-compose.yml            # Développement : db, backend, frontend, mobile
    ├── docker-compose.prod.yml       # Production : images publiées, rien à compiler
    ├── .env.example                  # Modèle des variables (développement)
    ├── .env.prod.example             # Modèle des variables (production)
    ├── ericsson-radio-stock/         # Backend Spring Boot
    │   └── src/main/java/com/ericsson/radiostock/
    │       ├── controller/           # 11 contrôleurs REST
    │       ├── model/                # Entités JPA
    │       ├── repository/           # Spring Data
    │       ├── security/             # JWT, filtre, configuration
    │       └── dto/
    ├── ericsson-radio-stock-frontend/
    │   ├── src/                      # pages, components, services, context
    │   ├── nginx.conf.template       # Sert le site et relaie /api vers le backend
    │   └── vercel.json               # Proxy /api vers Render, routes SPA
    ├── ericsson-radio-stock-mobile/  # Application Expo
    └── scripts/
        ├── schema.sql                # Schéma complet de la base
        ├── demo_data.sql             # Région, dépôt et comptes de démonstration
        ├── init_prod.sql             # Production : région + premier administrateur
        ├── legacy_tables.sql         # Tables d'historique d'import (bases déjà créées)
        └── import_excel.py           # Import Excel en ligne de commande
```

</details>

## Démarrage rapide avec Docker

Prérequis : Docker avec Docker Compose. Les commandes se lancent depuis `projet/`.

1. Créer le fichier `.env` à partir du modèle :

   ```bash
   cd projet && cp .env.example .env
   ```

2. Le compléter :

   ```bash
   # Mot de passe de la base (au choix)
   SPRING_DATASOURCE_PASSWORD=un_mot_de_passe_local
   # Secret JWT : doit être encodé en Base64 -> openssl rand -base64 48
   JWT_SECRET=<résultat de la commande>
   # IP de la machine sur le réseau local (pour l'application mobile)
   HOST_IP=192.168.x.x
   ```

3. Construire et lancer :

   ```bash
   docker compose up -d --build
   ```

   Au premier lancement, PostgreSQL crée automatiquement les tables à partir de `scripts/schema.sql`. Ce script ne s'exécute que si le volume `pgdata` est vide.

4. Créer les comptes de démonstration (`admin` et `technicien`, avec le mot de passe choisi) :

   ```bash
   read -s ADMIN_PW
   ```

   ```bash
   docker compose exec -T db psql -U postgres -d stock_ericsson -v ON_ERROR_STOP=1 -v admin_pw="$ADMIN_PW" < scripts/demo_data.sql
   ```

5. Ouvrir :

   | Service | Adresse |
   | --- | --- |
   | Application web | http://localhost:3000 |
   | Application mobile | Expo Go, `exp://<HOST_IP>:8081` (même réseau Wi-Fi) |

L'API et la base ne sont pas exposées directement : Nginx relaie `/api` vers le backend sur le réseau interne de Compose.

Arrêter : `docker compose down`. Attention, `docker compose down -v` supprime aussi la base.

## Développement sans Docker

<details>
<summary><b>Lancer chaque partie séparément (backend, frontend, mobile)</b></summary>

Prérequis : JDK 21, Node.js 22, une base PostgreSQL 16.

**Base de données** (port 5433 sur la machine) :

```bash
docker run --name radio-stock-db -e POSTGRES_PASSWORD=motdepasse -e POSTGRES_DB=stock_ericsson -p 5433:5432 -d postgres:16
```

```bash
docker exec -i radio-stock-db psql -U postgres -d stock_ericsson < projet/scripts/schema.sql
```

**Backend** (http://localhost:8081) : copier `projet/ericsson-radio-stock/.env.example` en `.env` dans le même dossier, le compléter, puis :

```bash
cd projet/ericsson-radio-stock && ./mvnw spring-boot:run
```

**Frontend** (http://localhost:5173, appelle `http://localhost:8081/api` par défaut) :

```bash
cd projet/ericsson-radio-stock-frontend && npm install && npm run dev
```

**Mobile** :

```bash
cd projet/ericsson-radio-stock-mobile && npm install && npx expo start
```

</details>

## Variables d'environnement

<details>
<summary><b>Voir toutes les variables</b></summary>

| Variable | Utilisée par | Obligatoire | Rôle |
| --- | --- | --- | --- |
| `SPRING_DATASOURCE_PASSWORD` | backend, db | oui | Mot de passe PostgreSQL |
| `SPRING_DATASOURCE_URL` | backend | non | URL JDBC (par défaut `localhost:5433`) |
| `SPRING_DATASOURCE_USERNAME` | backend | non | Utilisateur (par défaut `postgres`) |
| `JWT_SECRET` | backend | oui | Clé de signature des jetons, encodée en Base64 |
| `CORS_ALLOWED_ORIGINS` | backend | non | Origines autorisées, séparées par des virgules |
| `JPA_SHOW_SQL` | backend | non | `true` pour afficher les requêtes SQL |
| `HOST_IP` | mobile (Compose) | oui avec Compose | IP de la machine pour Expo Go |
| `EXPO_TOKEN` | mobile (Compose) | non | Jeton Expo |
| `VITE_API_URL` | frontend (au build) | non | Adresse de l'API (`/api` derrière un proxy) |

Les fichiers `.env` ne sont jamais commités (voir `.gitignore`).

</details>

## Intégration et déploiement continus

Le pipeline est défini dans [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Il tourne sur chaque Pull Request vers `master`, sur chaque push sur `master`, et à la demande.

<p align="center"><img src="docs/assets/pipeline.svg" alt="Pipeline CI/CD" width="100%"></p>

| Job | Déclenchement | Rôle |
| --- | --- | --- |
| `backend` | PR et master | Démarre un PostgreSQL de test, charge le schéma, `./mvnw verify` |
| `frontend` | PR et master | `npm ci`, lint ESLint bloquant, build Vite |
| `mobile` | PR et master | `npm ci`, diagnostic `expo-doctor` |
| `docker` | PR et master, après les trois précédents | `docker compose build` |
| `gitleaks` | PR et master | Recherche de secrets dans tout l'historique Git |
| `trivy` (backend, frontend) | PR et master | Rapport HIGH et CRITICAL, puis barrière : échec sur toute faille CRITICAL non justifiée |
| `publish` | master seulement | Pousse les images sur GHCR, tags `latest` et SHA du commit |
| `deploy` | master seulement, après `publish` | Déploie sur Render l'image exacte du commit (`:<sha>`) |

`publish` attend `docker`, `gitleaks` et `trivy` : une image n'est jamais publiée si un contrôle de sécurité échoue. Le déploiement utilise le tag SHA et non `latest`, pour savoir exactement quel commit tourne en production et pouvoir revenir en arrière.

**Protection de `master`.** Une règle GitHub impose de passer par une Pull Request, exige que tous les contrôles soient verts et interdit les `force push`.

**Secrets GitHub nécessaires** : `JWT_SECRET` (tests du backend et build Compose) et `RENDER_DEPLOY_HOOK` (déploiement). La publication sur GHCR utilise le `GITHUB_TOKEN` automatique.

Images publiées :

- `ghcr.io/bechakhaled1932-coder/ericsson-radio-stock-backend`
- `ghcr.io/bechakhaled1932-coder/ericsson-radio-stock-frontend`

## Sécurité

- Mots de passe stockés avec BCrypt ; authentification sans état par JWT ; contrôle des rôles côté serveur (`@PreAuthorize`).
- Aucun secret dans le code : `.env` en local, Secrets GitHub dans la CI, variables d'environnement sur Render. Gitleaks bloque toute fuite dans l'historique.
- Trivy scanne les images à chaque PR. Les failles corrigeables le sont par mise à jour des dépendances (Spring Boot 3.5.16, Tomcat 10.1.59).
- Deux failles de `spring-webmvc` 6.2.19, corrigées uniquement dans Spring Framework 7, sont acceptées dans [`.trivyignore`](.trivyignore). Elles concernent `XsltView` et le rendu SSE, que l'application n'utilise pas. Chaque exception est justifiée et expire le 30 juin 2027, date à laquelle la barrière se remet à bloquer.
- Le conteneur du backend tourne avec un utilisateur non administrateur.

## Déploiement en ligne

| Composant | Hébergeur | Mise à jour |
| --- | --- | --- |
| Frontend | Vercel, racine `projet/ericsson-radio-stock-frontend`, `VITE_API_URL=/api` | Automatique à chaque push sur `master` |
| Backend | Render, service web depuis l'image GHCR | Job `deploy` (deploy hook) |
| Base | Render PostgreSQL | Schéma et données de démo chargés une fois |

`vercel.json` relaie `/api/*` vers le backend Render et renvoie les autres routes vers `index.html`. Sur Render, le backend reçoit `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET` et `CORS_ALLOWED_ORIGINS` (le domaine Vercel).

Initialiser une nouvelle base (URL externe Render dans `DB_URL`, saisie avec `read -s DB_URL`) :

```bash
docker run --rm -i postgres:16 psql "$DB_URL" -v ON_ERROR_STOP=1 < projet/scripts/schema.sql
```

```bash
docker run --rm -i postgres:16 psql "$DB_URL" -v ON_ERROR_STOP=1 -v admin_pw="$ADMIN_PW" < projet/scripts/demo_data.sql
```

## Mettre en production en entreprise

La production utilise `projet/docker-compose.prod.yml` : il démarre les images **déjà construites et scannées par la CI**, identifiées par le SHA du commit. Rien n'est compilé sur le serveur, et seul Nginx est exposé.

```bash
cd projet && cp .env.prod.example .env.prod && chmod 600 .env.prod
```

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

Le [guide de mise en production](docs/GUIDE_MISE_EN_PRODUCTION.md) détaille chaque étape :

| # | Étape |
| --- | --- |
| 1 | Choisir la version (SHA) et recopier les images dans le registre interne |
| 2 | Générer les secrets et remplir `.env.prod` |
| 3 | Démarrer et vérifier |
| 4 | Créer le premier administrateur (`scripts/init_prod.sql`, sans compte de démo) |
| 5 | Reprendre les fichiers Excel existants |
| 6 | Mettre le HTTPS derrière le reverse proxy de l'entreprise |
| 7 | Mettre à jour, revenir en arrière, sauvegarder et restaurer |
| 8 | Transposer la CI/CD dans l'outil interne |
| 9 | Passer la checklist de sécurité avant l'ouverture aux utilisateurs |

## Contribuer

On ne pousse jamais directement sur `master`.

```bash
git switch -c ma-branche
```

```bash
git add <fichiers> && git commit -m "Description claire du changement"
```

```bash
git push -u origin ma-branche && gh pr create --base master
```

La Pull Request ne peut être fusionnée que lorsque les 7 contrôles sont verts.

## Limites connues

- Offres gratuites : veille du backend après 15 minutes, base Render qui expire au bout de 30 jours.
- Le schéma est géré par des scripts SQL, pas encore par un outil de migration (Flyway prévu).
- Pas d'authentification d'entreprise (SSO) : comptes locaux uniquement.
- Pas de test automatique après déploiement ni de supervision (pas d'endpoint de santé).
- Application mobile utilisée avec Expo Go, sans APK publiée.
- Migration vers Spring Boot 4 / Spring Framework 7 à faire avant l'expiration des exceptions Trivy.

## Auteur

**Khaled BECHA** — élève ingénieur, École Nationale d'Ingénieurs de Sousse (ENISo), filière Génie Télécommunications Embarquées.
Stage d'été chez Ericsson Tunisie, 2026, encadré par M. Soufien Attia.
