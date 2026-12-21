CREATE TABLE IF NOT EXISTS iso_audit_log (
    id BIGSERIAL PRIMARY KEY,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    usuario_app TEXT,
    ip_origen TEXT,
    tabla_afectada TEXT NOT NULL,
    registro_id TEXT NOT NULL,
    accion TEXT NOT NULL CHECK (accion IN ('INSERT', 'UPDATE', 'DELETE')),
    datos_antes JSONB,
    datos_despues JSONB,
    motivo_cambio TEXT
);

CREATE INDEX IF NOT EXISTS idx_iso_audit_tabla_fecha
    ON iso_audit_log (tabla_afectada, occurred_at DESC);

CREATE TABLE IF NOT EXISTS iso_documentos_control (
    id SERIAL PRIMARY KEY,
    codigo_doc TEXT NOT NULL UNIQUE,
    titulo TEXT NOT NULL,
    proceso_area TEXT NOT NULL,
    clausula_iso TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0',
    estado TEXT NOT NULL DEFAULT 'VIGENTE'
        CHECK (estado IN ('BORRADOR', 'EN_REVISION', 'VIGENTE', 'OBSOLETO')),
    elaboro TEXT,
    aprobo TEXT,
    fecha_vigencia DATE,
    fecha_revision DATE,
    ruta_evidencia TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS iso_riesgos_oportunidades (
    id SERIAL PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('RIESGO', 'OPORTUNIDAD')),
    proceso_area TEXT NOT NULL,
    clausula_iso TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    factor_climatico_contexto BOOLEAN NOT NULL DEFAULT FALSE,
    probabilidad INT CHECK (probabilidad BETWEEN 1 AND 5),
    impacto INT CHECK (impacto BETWEEN 1 AND 5),
    nivel_prioridad INT GENERATED ALWAYS AS (COALESCE(probabilidad, 1) * COALESCE(impacto, 1)) STORED,
    accion_plan TEXT NOT NULL,
    responsable TEXT,
    fecha_compromiso DATE,
    estado TEXT NOT NULL DEFAULT 'ABIERTA' CHECK (estado IN ('ABIERTA', 'EN_EJECUCION', 'CERRADA')),
    evidencia_eficacia TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS iso_no_conformidades (
    id SERIAL PRIMARY KEY,
    codigo_nc TEXT NOT NULL UNIQUE,
    origen TEXT NOT NULL CHECK (origen IN ('AUDITORIA_INTERNA', 'CLIENTE', 'OPERACION', 'DOCUMENTAL', 'EXTERNA')),
    proceso_area TEXT NOT NULL,
    clausula_iso TEXT NOT NULL,
    referencia_entidad TEXT,
    descripcion TEXT NOT NULL,
    contencion_inmediata TEXT,
    causa_raiz TEXT,
    accion_correctiva TEXT,
    responsable TEXT,
    fecha_deteccion DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_cierre DATE,
    eficacia_verificada BOOLEAN NOT NULL DEFAULT FALSE,
    estado TEXT NOT NULL DEFAULT 'ABIERTA' CHECK (estado IN ('ABIERTA', 'ANALISIS', 'VERIFICACION', 'CERRADA')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION fn_iso_audit_trigger() RETURNS TRIGGER AS $$
DECLARE
    v_usuario TEXT := COALESCE(current_setting('app.current_user_login', true), current_user);
    v_ip TEXT := COALESCE(current_setting('app.client_ip', true), 'local');
    v_motivo TEXT := NULLIF(current_setting('app.change_reason', true), '');
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO iso_audit_log (usuario_app, ip_origen, tabla_afectada, registro_id, accion, datos_despues, motivo_cambio)
        VALUES (v_usuario, v_ip, TG_TABLE_NAME, COALESCE(NEW.id::text, ''), 'INSERT', to_jsonb(NEW), v_motivo);
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO iso_audit_log (usuario_app, ip_origen, tabla_afectada, registro_id, accion, datos_antes, datos_despues, motivo_cambio)
        VALUES (v_usuario, v_ip, TG_TABLE_NAME, COALESCE(NEW.id::text, ''), 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), v_motivo);
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        INSERT INTO iso_audit_log (usuario_app, ip_origen, tabla_afectada, registro_id, accion, datos_antes, motivo_cambio)
        VALUES (v_usuario, v_ip, TG_TABLE_NAME, COALESCE(OLD.id::text, ''), 'DELETE', to_jsonb(OLD), v_motivo);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_iso_audit_doc_equipo ON documentos_equipo;
CREATE TRIGGER trg_iso_audit_doc_equipo
AFTER INSERT OR UPDATE OR DELETE ON documentos_equipo
FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();

DROP TRIGGER IF EXISTS trg_iso_audit_doc_empleado ON documentos_empleado;
CREATE TRIGGER trg_iso_audit_doc_empleado
AFTER INSERT OR UPDATE OR DELETE ON documentos_empleado
FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();

DROP TRIGGER IF EXISTS trg_iso_audit_extintores ON extintores;
CREATE TRIGGER trg_iso_audit_extintores
AFTER INSERT OR UPDATE OR DELETE ON extintores
FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();
