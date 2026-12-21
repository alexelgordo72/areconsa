CREATE TABLE IF NOT EXISTS iso_plan_implementacion (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    fase SMALLINT NOT NULL CHECK (fase BETWEEN 1 AND 6),
    fase_nombre VARCHAR(120) NOT NULL,
    semana_inicio SMALLINT NOT NULL,
    semana_fin SMALLINT NOT NULL,
    capitulo_iso VARCHAR(40) NOT NULL,
    actividad TEXT NOT NULL,
    entregable TEXT NOT NULL,
    responsable VARCHAR(120) DEFAULT 'Líder SGC',
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado IN ('PENDIENTE', 'EN_PROCESO', 'COMPLETADO')),
    evidencia_ref VARCHAR(255) DEFAULT '',
    observaciones TEXT DEFAULT '',
    fecha_cierre TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_audit_iso_plan_implementacion ON iso_plan_implementacion;
CREATE TRIGGER trg_audit_iso_plan_implementacion
AFTER INSERT OR UPDATE OR DELETE ON iso_plan_implementacion
FOR EACH ROW EXECUTE FUNCTION fn_iso_audit_trigger();

INSERT INTO iso_plan_implementacion
(codigo, fase, fase_nombre, semana_inicio, semana_fin, capitulo_iso, actividad, entregable)
VALUES
('IMP-01', 1, 'Diagnóstico y Liderazgo', 1, 1, '4 - 10', 'Diagnóstico de brechas (Gap Analysis) SIGA vs. operación', 'Informe de brechas por numeral'),
('IMP-02', 1, 'Diagnóstico y Liderazgo', 2, 2, '4.1 / 4.2', 'Matriz DOFA/PESTEL (con factor climático) y Partes Interesadas', 'Matrices 4.1 y 4.2 aprobadas'),
('IMP-03', 1, 'Diagnóstico y Liderazgo', 3, 3, '4.3 / 5.1-5.3', 'Definir Alcance, Política, Objetivos de Calidad y Líderes', 'Política firmada y acta de roles'),
('IMP-04', 2, 'Procesos, Riesgos y KPI', 4, 5, '4.4', 'Validar y completar caracterización de los 8 procesos en SIGA', '8 fichas de caracterización'),
('IMP-05', 2, 'Procesos, Riesgos y KPI', 6, 7, '6.1', 'Cargar matriz de Riesgos y Oportunidades en SIGA (6.1)', 'Registros activos en /iso/riesgos-oportunidades'),
('IMP-06', 2, 'Procesos, Riesgos y KPI', 8, 9, '6.2 / 6.3', 'Definir KPI por proceso y protocolo de Gestión del Cambio', 'Tablero de indicadores y protocolo 6.3'),
('IMP-07', 3, 'Soporte y Control Documental', 10, 11, '7.2 / 7.3', 'Alinear perfiles de cargo, licencias y plan de capacitación', 'Perfiles y actas de socialización'),
('IMP-08', 3, 'Soporte y Control Documental', 12, 13, '7.5', 'Depurar formatos vigentes en Documentos (7.5) y TRD', 'Listado maestro en SIGA 7.5'),
('IMP-09', 3, 'Soporte y Control Documental', 14, 14, '7.1.3 / 7.1.5', 'Documentar mantenimiento TI/backups y control de medición', 'Plan de mantenimiento y calibración'),
('IMP-10', 4, 'Estandarización Operativa', 15, 16, '8.2', 'Estandarizar cotizaciones, órdenes de servicio y cambios', 'Flujo comercial controlado'),
('IMP-11', 4, 'Estandarización Operativa', 17, 18, '8.4', 'Establecer selección y evaluación de proveedores críticos', 'Matriz de proveedores evaluados'),
('IMP-12', 4, 'Estandarización Operativa', 19, 20, '8.5 / 8.7', 'Consolidar registros de flota, combustible y Salidas No Conformes', 'Operación trazable en SIGA y NC 8.7'),
('IMP-13', 5, 'Medición y Auditoría Interna', 21, 22, '9.1', 'Aplicar encuestas de satisfacción y consolidar KPI + Bitácora', 'Informe de desempeño y satisfacción'),
('IMP-14', 5, 'Medición y Auditoría Interna', 23, 23, '9.2', 'Ejecutar Auditoría Interna completa a los 8 procesos', 'Informe de auditoría y hallazgos en 10.2'),
('IMP-15', 5, 'Medición y Auditoría Interna', 24, 25, '9.3 / 10.2', 'Cerrar acciones correctivas y realizar Revisión por la Dirección', 'Acta 9.3 y eficacia de NC en SIGA'),
('IMP-16', 6, 'Certificación Externa', 26, 26, 'Todos', 'Verificar cierre de hallazgos y agendar Ente Certificador', 'Cronograma oficial de certificación'),
('IMP-17', 6, 'Certificación Externa', 27, 27, 'Todos', 'Auditoría Externa Fase 1 (Revisión Documental)', 'Informe Fase 1 sin no conformidades mayores'),
('IMP-18', 6, 'Certificación Externa', 28, 28, 'Todos', 'Auditoría Externa Fase 2 (En sitio / Operativa)', 'Recomendación de certificación ISO 9001:2026')
ON CONFLICT (codigo) DO NOTHING;
