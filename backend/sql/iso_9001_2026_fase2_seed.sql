UPDATE iso_plan_implementacion SET
 objetivo_simple='Documentar entradas, actividades, salidas y controles de los 8 procesos.',
 pregunta_auditor='¿Cómo interactúan los procesos y quién responde por cada salida?',
 modulo_siga='docs' WHERE codigo='IMP-04';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Anticipar fallas de flota, combustible, clima y cartera con controles claros.',
 pregunta_auditor='¿Cómo evalúan riesgos, oportunidades y clima antes de que afecten la obra?',
 modulo_siga='risks' WHERE codigo='IMP-05';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Medir el desempeño con metas claras y controlar cambios sin desorden.',
 pregunta_auditor='¿Cómo saben si cumplen sus objetivos y cómo manejan cambios en SIGA o flota?',
 modulo_siga='docs' WHERE codigo='IMP-06';
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Revisar mapa de procesos','Validar en SIGA la relación entre procesos estratégicos, misionales y de apoyo.','Mapa actualizado con líderes.'),
 (2,'Levantar entradas y salidas','Definir qué recibe, transforma y entrega cada proceso en operación real.','Borrador de 8 fichas completas.'),
 (3,'Asignar recursos y controles','Indicar roles, equipos, software SIGA y controles clave por proceso.','Controles alineados a la práctica.'),
 (4,'Aprobar y publicar fichas','Cargar las 8 caracterizaciones vigentes en Documentos (7.5).','Códigos 7.5 vinculados en IMP-04.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-04' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Identificar riesgos por proceso','Listar fallas mecánicas, desvíos de combustible, clima y rotación.','Lista validada con líderes.'),
 (2,'Valorar impacto y clima','Asignar prioridad, tipo y si aplica factor climático en cada registro.','Prioridades definidas.'),
 (3,'Cargar en Riesgos (6.1)','Registrar riesgos y oportunidades en la pestaña Riesgos (6.1) de SIGA.','Registros visibles en SIGA.'),
 (4,'Definir controles y dueño','Asignar acción preventiva, responsable y fecha de revisión por riesgo.','Riesgos con dueño y control.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-05' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Definir 1 o 2 KPI por proceso','Elegir métricas reales: disponibilidad de flota, gal/h, entregas y satisfacción.','Ficha de KPI con fórmula y meta.'),
 (2,'Conectar fuente y frecuencia','Establecer si el dato sale de SIGA, responsable y corte de medición.','Calendario de medición aprobado.'),
 (3,'Crear protocolo de cambios','Definir pasos para aprobar cambios en software, maquinaria o personal.','Formato 6.3 con impacto.'),
 (4,'Cargar en Documentos (7.5)','Subir matriz KPI y protocolo 6.3 al listado maestro de SIGA.','Códigos 7.5 vinculados en IMP-06.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-06' ON CONFLICT (plan_id,orden) DO NOTHING;
