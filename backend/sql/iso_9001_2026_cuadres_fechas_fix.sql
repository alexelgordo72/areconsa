BEGIN;
CREATE TABLE IF NOT EXISTS bak_cuadres_fechas_20261221 AS
  SELECT * FROM combustible_bidon_cuadres WHERE id IN (2, 4, 7);
CREATE TABLE IF NOT EXISTS bak_despachos_fechas_20261221 AS
  SELECT * FROM combustible_bidon_despachos
  WHERE cuadre_id IN (2, 4, 7) AND fecha < DATE '2026-10-01';

UPDATE combustible_bidon_cuadres SET fecha = DATE '2026-10-02' WHERE id = 2 AND fecha = DATE '2026-09-02';
UPDATE combustible_bidon_cuadres SET fecha = DATE '2026-10-06' WHERE id = 4 AND fecha = DATE '2026-09-06';
UPDATE combustible_bidon_cuadres SET fecha = DATE '2026-10-13' WHERE id = 7 AND fecha = DATE '2026-09-13';

UPDATE combustible_bidon_despachos SET fecha = DATE '2026-10-02' WHERE cuadre_id = 2 AND fecha = DATE '2026-09-02';
UPDATE combustible_bidon_despachos SET fecha = DATE '2026-10-06' WHERE cuadre_id = 4 AND fecha = DATE '2026-09-06';
UPDATE combustible_bidon_despachos SET fecha = DATE '2026-10-13' WHERE cuadre_id = 7 AND fecha = DATE '2026-09-13';
COMMIT;
