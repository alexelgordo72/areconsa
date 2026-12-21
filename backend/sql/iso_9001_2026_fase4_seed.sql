UPDATE iso_plan_implementacion SET
 objetivo_simple='Garantizar claridad desde la cotización hasta la orden y cambios del cliente.',
 pregunta_auditor='¿Cómo revisan requisitos antes de cotizar y cómo controlan cambios de obra?',
 modulo_siga='docs' WHERE codigo='IMP-10';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Controlar proveedores críticos de repuestos, taller, combustible y terceros.',
 pregunta_auditor='¿Bajo qué criterios seleccionan, evalúan y reevalúan a sus proveedores?',
 modulo_siga='docs' WHERE codigo='IMP-11';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Asegurar operación diaria trazable en SIGA y manejo de fallas en campo.',
 pregunta_auditor='¿Cómo controlan combustible y flota, y qué hacen si una máquina falla?',
 modulo_siga='ncs' WHERE codigo='IMP-12';
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Estandarizar solicitud y oferta','Definir datos mínimos antes de cotizar: equipo, plazo, tarifa y condiciones.','Flujo comercial documentado.'),
 (2,'Confirmar capacidad operativa','Verificar disponibilidad de maquinaria y operario antes de aprobar oferta.','Checklist previo a cotizar.'),
 (3,'Formalizar contrato u orden','Guardar aceptación escrita del cliente antes de despachar equipo a obra.','Expediente comercial trazable.'),
 (4,'Registrar cambios de alcance','Dejar soporte de prórrogas, cambios de máquina o tarifas acordadas.','Historial de cambios vinculado.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-10' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Clasificar proveedores críticos','Priorizar los que impactan flota, combustible, mantenimiento y subcontratos.','Listado crítico priorizado.'),
 (2,'Definir criterios de evaluación','Establecer puntaje en calidad, cumplimiento, precio, soporte y docs.','Formato de evaluación aprobado.'),
 (3,'Evaluar proveedores activos','Calificar desempeño del periodo con evidencias de entregas y fallas.','Matriz con semáforo.'),
 (4,'Tratar bajo desempeño','Documentar planes de mejora, reemplazo o feedback a proveedores.','Soportes guardados en 7.5.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-11' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Consolidar cuadre combustible','Mantener registro diario GO-FOR-005 y control Kardex GO-FOR-004 en SIGA.','Registros continuos sin vacíos.'),
 (2,'Trazar flota y horómetros','Asegurar hojas de vida, entregas de equipo y novedades diarias en SIGA.','Expedientes de equipos al día.'),
 (3,'Definir Salidas No Conformes','Documentar qué hacer ante falla en obra, insumo malo o error de cobro.','Guía rápida de contención 8.7.'),
 (4,'Enlazar desvíos con NC (10.2)','Registrar casos recurrentes en la pestaña No Conformidades (10.2).','NC abiertas con responsable.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-12' ON CONFLICT (plan_id,orden) DO NOTHING;
