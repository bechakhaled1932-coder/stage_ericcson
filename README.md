# Ericsson Radio Stock — Plateforme de gestion et traçabilité des cartes RADIO

Plateforme web développée dans le cadre d'un stage chez Ericsson Tunisie, permettant la gestion, la traçabilité et le suivi géographique du matériel RADIO (cartes) entre les dépôts et sites Ericsson en Tunisie.

## Sommaire

- [Contexte](#contexte)
- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Installation](#installation)
- [Utilisation](#utilisation)
- [Structure du projet](#structure-du-projet)

## Contexte

Le suivi du stock de cartes RADIO se faisait jusqu'ici via des fichiers Excel partagés entre les équipes. Cette plateforme digitalise ce processus : gestion du stock en temps réel, traçabilité unitaire (numéro de série), déclaration de pannes, remplacements sur site, et visualisation géographique par dépôt.

## Fonctionnalités

- **Authentification & rôles** : JWT, 5 profils (Admin, Responsable Stock, Support Technique, Technicien Terrain, Responsable Régional), permissions par endpoint
- **Gestion du stock** : réception de cartes (unitaire ou en quantité), création de nouveaux types de cartes à la volée
- **Pannes** : déclaration et suivi du cycle de vie (déclarée → en analyse → en réparation → résolue)
- **Remplacements** : traçabilité complète ancienne/nouvelle carte, site, technicien
- **Carte interactive** : visualisation des dépôts sur la carte de la Tunisie (Leaflet), inventaire au clic
- **Dashboard** : graphiques de répartition du stock (par statut, par dépôt)
- **Administration** : gestion des utilisateurs et des dépôts
- **Import Excel** : import de fichiers de stock/retours (format structuré ou legacy), avec saisie manuelle en alternative
- **Thème clair/sombre**, interface responsive (desktop + mobile)

## Stack technique

**Backend**
- Java 21, Spring Boot 3.3, Spring Data JPA, Spring Security
- PostgreSQL 16 (Docker)
- JWT (JJWT) pour l'authentification
- Apache POI pour l'import Excel

**Frontend**
- React 18 (Vite)
- React Router, Axios
- Leaflet / React-Leaflet (carte interactive)
- Recharts (graphiques)

## Architecture

Le modèle de données distingue le **catalogue produit** (`carte`, type de carte) des **exemplaires physiques** (`carte_instance`, avec numéro de série unique et statut), permettant une traçabilité individuelle complète. Chaque mouvement (réception, transfert, installation, retrait, retour) est historisé dans la table `mouvement`. Le stock affiché n'est jamais un compteur stocké : il est toujours calculé à la volée à partir des `carte_instance` existantes, pour garantir la cohérence des données.

Tables principales : `region`, `depot`, `site`, `utilisateur`, `carte`, `carte_instance`, `mouvement`, `panne`, `remplacement`.

## Installation

### Prérequis
- Java 21 (JDK complet)
- Node.js 18+
- Docker

### Base de données

```bash
docker run --name ericsson-db \
  -e POSTGRES_PASSWORD=motdepasse \
  -e POSTGRES_DB=stock_ericsson \
  -p 5433:5432 \
  -v ericsson-db-data:/var/lib/postgresql/data \
  -d postgres:16
```

Exécuter le script de création des tables (`schema.sql`, voir dossier `/scripts` ou base de données) via `psql`.

### Backend

```bash
cd ericsson-radio-stock
# Configurer src/main/resources/application.properties (voir application.properties.example)
mvn spring-boot:run
```

Backend disponible sur `http://localhost:8081`.

### Frontend

```bash
cd ericsson-radio-stock-frontend
npm install
npm run dev
```

Frontend disponible sur `http://localhost:5173`.

## Utilisation

1. Se connecter avec un compte existant (ou en créer un via un compte `ADMIN`)
2. Selon le rôle, accéder aux modules : Stock, Pannes, Remplacements, Carte, Administration
3. Les administrateurs peuvent importer des données depuis Excel ou les saisir manuellement via la page Administration

## Structure du projet
projet/
├── ericsson-radio-stock/ # Backend Spring Boot
│ └── src/main/java/com/ericsson/radiostock/
│ ├── model/ # Entités JPA
│ ├── repository/ # Repositories Spring Data
│ ├── controller/ # Contrôleurs REST
│ ├── security/ # JWT, filtres, configuration
│ └── dto/ # Objets de transfert
├── ericsson-radio-stock-frontend/ # Frontend React
│ └── src/
│ ├── pages/ # Écrans principaux
│ ├── components/ # Composants réutilisables
│ ├── services/ # Appels API
│ └── context/ # État global (auth, thème)
└── scripts/ # Scripts utilitaires (migration, import)

## Auteur

Khaled — Stage, Ericsson Tunisie, École Nationale d'Ingénieurs de Sousse (ENISo)
