UPDATE iso_plan_implementacion SET
 objetivo_simple='Llegar a la auditoría externa sin pendientes críticos y con fecha firme.',
 pregunta_auditor='¿Están listos los cierres previos y confirmado el alcance con el ente?',
 modulo_siga='audit' WHERE codigo='IMP-16';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Superar la revisión documental inicial y corregir observaciones a tiempo.',
 pregunta_auditor='¿Se atendieron todas las inquietudes documentales antes de Fase 2?',
 modulo_siga='docs' WHERE codigo='IMP-17';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Demostrar el SGC operando en vivo y lograr la recomendación de certificación.',
 pregunta_auditor='¿Cómo evidencian cumplimiento diario en SIGA, taller, obra y liderazgo?',
 modulo_siga='audit' WHERE codigo='IMP-18';
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Verificar cierre de pendientes','Revisar que no queden NC internas abiertas ni documentos en borrador.','Checklist pre-auditoría listo.'),
 (2,'Elegir ente certificador','Comparar propuestas de ente acreditado acorde al alcance de ARECONSA.','Contrato u orden de servicio.'),
 (3,'Confirmar plan de auditoría','Alinear fechas, sedes, obras y participantes con el auditor líder.','Agenda oficial aprobada.'),
 (4,'Hacer simulacro rápido','Ensayar acceso a SIGA, Bitácora, Documentos 7.5, Riesgos y 10.2.','Equipo listo en navegación.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-16' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Entregar dossier y accesos','Mostrar Alcance, Política, Riesgos, Auditoría Interna y Acta 9.3.','Revisión Fase 1 ejecutada.'),
 (2,'Acompañar sesión documental','Tomar nota detallada de observaciones o hallazgos señalados.','Informe Fase 1 recibido.'),
 (3,'Cerrar ajustes documentales','Corregir observaciones y registrar cada cambio en SIGA y Bitácora.','Evidencia de cierre lista.'),
 (4,'Confirmar paso a Fase 2','Validar con el auditor líder disponibilidad para visita en sitio.','Confirmación oficial Fase 2.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-17' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Acompañar entrevistas','Coordinar sesiones con Gerencia, líderes de proceso y operarios.','Agenda Fase 2 cumplida.'),
 (2,'Demostrar registros en vivo','Mostrar en SIGA combustible, flota, 7.5, Riesgos 6.1, 10.2 y Bitácora.','Trazabilidad validada.'),
 (3,'Atender hallazgos si surgen','Cargar en 10.2 cualquier NC y enviar plan de acción en plazo.','Plan aceptado por el ente.'),
 (4,'Archivar certificado y ciclo','Subir informe/certificado en 7.5 y agendar seguimiento anual.','Certificación registrada.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-18' ON CONFLICT (plan_id,orden) DO NOTHING;
