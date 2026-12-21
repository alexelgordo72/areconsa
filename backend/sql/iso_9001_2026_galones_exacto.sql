BEGIN;
CREATE TABLE IF NOT EXISTS bak_despachos_gal_20261221 AS
  SELECT id, litros, galones FROM combustible_bidon_despachos WHERE litros > 0;
CREATE TABLE IF NOT EXISTS bak_cuadres_gal_20261221 AS
  SELECT id, total_litros, total_galones FROM combustible_bidon_cuadres WHERE total_litros > 0;

UPDATE combustible_bidon_despachos
  SET galones = ROUND(litros / 3.785411784::numeric, 3)
  WHERE litros > 0 AND ABS(galones - ROUND(litros / 3.785411784::numeric, 3)) > 0;

UPDATE combustible_bidon_cuadres
  SET total_galones = ROUND(total_litros / 3.785411784::numeric, 3)
  WHERE total_litros > 0 AND ABS(total_galones - ROUND(total_litros / 3.785411784::numeric, 3)) > 0;
COMMIT;
