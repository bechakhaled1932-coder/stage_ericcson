-- Initialisation d'une base de PRODUCTION : une région et le premier compte administrateur.
-- Aucun compte de démonstration. Le dépôt, les sites et les autres utilisateurs se créent
-- ensuite depuis la page Administration de l'application.
--
-- Usage (mot de passe saisi au clavier, jamais écrit dans un fichier) :
--   read -s ADMIN_PW
--   docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db \
--     psql -U postgres -d stock_ericsson -v ON_ERROR_STOP=1 \
--     -v region_code=TUN -v region_nom=Tunis \
--     -v admin_login=prenom.nom -v admin_email=prenom.nom@example.com \
--     -v admin_nom=Nom -v admin_prenom=Prenom -v admin_pw="$ADMIN_PW" < scripts/init_prod.sql
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO region (code, nom)
SELECT :'region_code', :'region_nom'
WHERE NOT EXISTS (SELECT 1 FROM region WHERE code = :'region_code');

INSERT INTO utilisateur (nom, prenom, email, login, mot_de_passe, role, actif, region_id)
VALUES (:'admin_nom', :'admin_prenom', :'admin_email', :'admin_login',
        crypt(:'admin_pw', gen_salt('bf', 10)), 'ADMIN', true,
        (SELECT id FROM region WHERE code = :'region_code'));

COMMIT;
