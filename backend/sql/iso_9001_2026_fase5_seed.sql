UPDATE iso_plan_implementacion SET
 objetivo_simple='Medir percepción del cliente y analizar datos reales de SIGA para decidir.',
 pregunta_auditor='¿Qué resultados muestran sus indicadores, encuestas y bitácora de auditoría?',
 modulo_siga='audit' WHERE codigo='IMP-13';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Comprobar con ojos independientes si todo el SGC cumple antes del ente.',
 pregunta_auditor='¿Auditaron todos los procesos con auditor independiente y qué hallaron?',
 modulo_siga='ncs' WHERE codigo='IMP-14';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Eliminar la causa raíz de los hallazgos y validar el SGC con Gerencia.',
 pregunta_auditor='¿Cómo verificaron eficacia de las acciones y qué decidió Gerencia en 9.3?',
 modulo_siga='ncs' WHERE codigo='IMP-15';
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Aplicar encuesta satisfacción','Enviar encuesta breve a clientes activos sobre equipo, soporte y tiempos.','Respuestas consolidadas.'),
 (2,'Consolidar KPI de 8 procesos','Reunir datos reales acumulados (ideal 3 meses) y comparar con la meta.','Tablero de resultados 9.1.'),
 (3,'Revisar trazabilidad Bitácora','Verificar en SIGA que los cambios críticos quedan en iso_audit_log.','Muestra revisada sin brechas.'),
 (4,'Analizar tendencias y mejoras','Redactar informe corto de hallazgos, desvíos y acciones sugeridas.','Informe cargado en 7.5.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-13' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Definir plan y auditor','Designar auditor independiente (formado o externo) y agenda por proceso.','Plan de auditoría socializado.'),
 (2,'Ejecutar pruebas y entrevistas','Revisar evidencias reales en SIGA, taller, obra y archivo documental.','Notas de verificación.'),
 (3,'Emitir informe de auditoría','Clasificar hallazgos en NC mayores, menores, observaciones y fortalezas.','Informe firmado en 7.5.'),
 (4,'Cargar hallazgos en 10.2','Ingresar cada no conformidad en la pestaña No Conformidades (10.2).','Todas las NC creadas en SIGA.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-14' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Analizar causa raíz','Aplicar 5 Porqués o Ishikawa a cada NC abierta en SIGA (10.2).','Causa raíz documentada por NC.'),
 (2,'Ejecutar y cerrar acciones','Cumplir planes, verificar eficacia y cerrar NC con evidencia en 10.2.','NC cerradas sin reapertura.'),
 (3,'Preparar entradas de 9.3','Resumir KPI, satisfacción, riesgos, proveedores, auditorías y recursos.','Presentación ejecutiva lista.'),
 (4,'Celebrar Revisión Dirección','Emitir acta firmada con decisiones, responsables, fechas y recursos.','Acta 9.3 cargada en 7.5.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-15' ON CONFLICT (plan_id,orden) DO NOTHING;
