BEGIN;
CREATE TABLE IF NOT EXISTS bak_despachos_etl_20261221 AS
SELECT * FROM combustible_bidon_despachos
WHERE (UPPER(TRIM(recibo_numero)) IN ('RECIBO #','RECIBO#')
       AND UPPER(TRIM(equipo_nombre)) IN ('EQUIPO','MAQUINA'))
   OR (id IN (7, 48, 52)
       AND UPPER(TRIM(equipo_nombre)) = 'SIN INFORMACION'
       AND litros = 0 AND galones = 0);

DELETE FROM combustible_bidon_despachos
WHERE id IN (SELECT id FROM bak_despachos_etl_20261221);

SELECT COUNT(*) AS respaldadas_y_eliminadas FROM bak_despachos_etl_20261221;
SELECT COUNT(*) AS despachos_restantes FROM combustible_bidon_despachos;
COMMIT;
