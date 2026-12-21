INSERT INTO iso_no_conformidades (
  codigo_nc, origen, proceso_area, clausula_iso, referencia_entidad,
  descripcion, contencion_inmediata, responsable, fecha_deteccion, estado
) SELECT
  'NC-2026-002', 'OPERACION', 'Gestión Operativa', '8.5', 'GO-FOR-004',
  'Exceso de 1,399.341 gal en salidas vs entradas (26,633.807 vs 25,257.605) y 53 saldos negativos en 11 meses (Dic 2025-Nov 2026).',
  'Auditoría forense completada; migrar control a SIGA bloqueando saldos negativos sin ajuste autorizado.',
  'Operaciones', '2026-12-21', 'ABIERTA'
WHERE NOT EXISTS (
  SELECT 1 FROM iso_no_conformidades WHERE codigo_nc = 'NC-2026-002'
);
INSERT INTO iso_no_conformidades (
  codigo_nc, origen, proceso_area, clausula_iso, referencia_entidad,
  descripcion, contencion_inmediata, responsable, fecha_deteccion, estado
) SELECT
  'NC-2026-003', 'OPERACION', 'Gestión Operativa', '7.5.3', 'GO-FORM-001/002/004/005',
  'Códigos cruzados en encabezados, talonarios #163 (8101-8150) y #166 (8251-8300) sin entrega, 16 recibos duplicados y factor 3.78 (+20.030 gal en 52,961 lt).',
  'Consolidar consecutivos únicos y constante 3.785411784 lt/gal en SIGA.',
  'Operaciones', '2026-12-21', 'ABIERTA'
WHERE NOT EXISTS (
  SELECT 1 FROM iso_no_conformidades WHERE codigo_nc = 'NC-2026-003'
);
INSERT INTO iso_documentos_control (
  codigo_doc, titulo, proceso_area, clausula_iso, version,
  estado, elaboro, aprobo, fecha_vigencia
) SELECT
  'INF-FOR-COMB-2026-001',
  'Informe de Auditoría Forense de Combustible 2026 (6 libros Excel)',
  'Gestión Operativa', '9.1', '1.0', 'VIGENTE', 'TI / Calidad', 'Gerencia', '2026-12-21'
WHERE NOT EXISTS (
  SELECT 1 FROM iso_documentos_control WHERE codigo_doc = 'INF-FOR-COMB-2026-001'
);
