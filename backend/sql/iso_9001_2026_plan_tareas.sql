ALTER TABLE iso_plan_implementacion
  ADD COLUMN IF NOT EXISTS objetivo_simple TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pregunta_auditor TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS modulo_siga VARCHAR(40) DEFAULT '';

CREATE TABLE IF NOT EXISTS iso_plan_tareas (
  id SERIAL PRIMARY KEY,
  plan_id INT NOT NULL REFERENCES iso_plan_implementacion(id) ON DELETE CASCADE,
  orden SMALLINT NOT NULL,
  titulo VARCHAR(180) NOT NULL,
  guia_paso TEXT NOT NULL,
  criterio_cierre TEXT NOT NULL,
  completada BOOLEAN NOT NULL DEFAULT FALSE,
  evidencia_ref VARCHAR(255) DEFAULT '',
  nota TEXT DEFAULT '',
  fecha_cierre TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (plan_id, orden)
);

DROP TRIGGER IF EXISTS trg_audit_iso_plan_tareas ON iso_plan_tareas;
CREATE TRIGGER trg_audit_iso_plan_tareas
AFTER INSERT OR UPDATE OR DELETE ON iso_plan_tareas
FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
