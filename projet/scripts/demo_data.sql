-- Base minimale pour l'environnement de démonstration en ligne :
-- la région et l'unique dépôt (Radès), plus les comptes de démonstration.
-- Les cartes sont ajoutées depuis l'application (import Excel ou réception manuelle).
-- Usage : psql "$DB_URL" -v ON_ERROR_STOP=1 -v admin_pw="..." < demo_data.sql
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO region (code, nom) VALUES ('TUN', 'Tunis');

INSERT INTO depot (nom, adresse, latitude, longitude, date_creation, region_id) VALUES
 ('Dépôt Radès', 'Radès, Tunis', 36.7681, 10.2750, now(), (SELECT id FROM region WHERE code = 'TUN'));

-- Comptes de démonstration (mot de passe fourni au lancement, jamais écrit dans ce fichier)
INSERT INTO utilisateur (nom, prenom, email, login, mot_de_passe, role, actif) VALUES
 ('Admin',      'Démo', 'admin@demo.local',      'admin',      crypt(:'admin_pw', gen_salt('bf', 10)), 'ADMIN',              true),
 ('Technicien', 'Démo', 'technicien@demo.local', 'technicien', crypt(:'admin_pw', gen_salt('bf', 10)), 'TECHNICIEN_TERRAIN', true);

COMMIT;
