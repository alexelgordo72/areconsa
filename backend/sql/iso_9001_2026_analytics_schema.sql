CREATE TABLE IF NOT EXISTS staging_excel_lotes (
  id SERIAL PRIMARY KEY,
  proceso_codigo VARCHAR(10) NOT NULL,
  nombre_archivo VARCHAR(255) NOT NULL,
  sha256 CHAR(64) NOT NULL,
  periodo_ref VARCHAR(60) DEFAULT '',
  total_filas INT NOT NULL DEFAULT 0,
  estado VARCHAR(30) NOT NULL DEFAULT 'CARGADO',
  cargado_por VARCHAR(100) DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS staging_excel_filas (
  id BIGSERIAL PRIMARY KEY,
  lote_id INT NOT NULL REFERENCES staging_excel_lotes(id) ON DELETE CASCADE,
  hoja VARCHAR(120) NOT NULL,
  fila_num INT NOT NULL,
  datos JSONB NOT NULL,
  estado_cruce VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
  detalle_cruce TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_st_filas_lote
  ON staging_excel_filas(lote_id, estado_cruce);
CREATE TABLE IF NOT EXISTS ml_model_runs (
  id SERIAL PRIMARY KEY,
  modelo VARCHAR(80) NOT NULL,
  version VARCHAR(30) NOT NULL,
  entidad VARCHAR(80) NOT NULL,
  filas_usadas INT NOT NULL DEFAULT 0,
  metricas JSONB DEFAULT '{}'::jsonb,
  ruta_artefacto VARCHAR(255) DEFAULT '',
  estado VARCHAR(30) NOT NULL DEFAULT 'OK',
  ejecutado_por VARCHAR(100) DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS ml_predictions (
  id BIGSERIAL PRIMARY KEY,
  run_id INT NOT NULL REFERENCES ml_model_runs(id) ON DELETE CASCADE,
  entidad VARCHAR(80) NOT NULL,
  entidad_id VARCHAR(80) NOT NULL,
  score NUMERIC(6,2) NOT NULL,
  nivel VARCHAR(20) NOT NULL,
  razones JSONB DEFAULT '[]'::jsonb,
  revisada BOOLEAN NOT NULL DEFAULT FALSE,
  accion_tomada TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS ia_analysis_runs (
  id SERIAL PRIMARY KEY,
  tipo_analisis VARCHAR(60) NOT NULL,
  prompt_version VARCHAR(30) NOT NULL,
  proveedor VARCHAR(30) NOT NULL,
  modelo VARCHAR(80) DEFAULT '',
  hash_entrada CHAR(64) NOT NULL,
  salida JSONB NOT NULL,
  estado_revision VARCHAR(20) NOT NULL DEFAULT 'BORRADOR',
  revisado_por VARCHAR(100) DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS export_log (
  id SERIAL PRIMARY KEY,
  usuario VARCHAR(100) DEFAULT '',
  formato VARCHAR(10) NOT NULL,
  reporte_codigo VARCHAR(80) NOT NULL,
  filtros JSONB DEFAULT '{}'::jsonb,
  sha256 CHAR(64) DEFAULT '',
  archivado_7_5 BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS trg_audit_st_lotes ON staging_excel_lotes;
CREATE TRIGGER trg_audit_st_lotes AFTER INSERT OR UPDATE OR DELETE
  ON staging_excel_lotes FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
DROP TRIGGER IF EXISTS trg_audit_ml_runs ON ml_model_runs;
CREATE TRIGGER trg_audit_ml_runs AFTER INSERT OR UPDATE OR DELETE
  ON ml_model_runs FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
DROP TRIGGER IF EXISTS trg_audit_ia_runs ON ia_analysis_runs;
CREATE TRIGGER trg_audit_ia_runs AFTER INSERT OR UPDATE OR DELETE
  ON ia_analysis_runs FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
DROP TRIGGER IF EXISTS trg_audit_export_log ON export_log;
CREATE TRIGGER trg_audit_export_log AFTER INSERT OR UPDATE OR DELETE
  ON export_log FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
