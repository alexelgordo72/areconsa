UPDATE iso_plan_implementacion SET
 objetivo_simple='Asegurar personal competente, licencias vigentes y conciencia de calidad.',
 pregunta_auditor='¿Cómo demuestran que operarios y líderes son competentes y conocen la Política?',
 modulo_siga='docs' WHERE codigo='IMP-07';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Usar solo versiones vigentes y evitar documentos obsoletos en obra o PC.',
 pregunta_auditor='¿Cómo garantizan que en campo y oficina usan la última versión aprobada?',
 modulo_siga='docs' WHERE codigo='IMP-08';
UPDATE iso_plan_implementacion SET
 objetivo_simple='Mantener operativa la infraestructura TI, la flota y la exactitud de medición.',
 pregunta_auditor='¿Cómo respaldan SIGA y verifican horómetros o medidores de combustible?',
 modulo_siga='docs' WHERE codigo='IMP-09';
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Actualizar perfiles de cargo','Definir educación, experiencia, licencias y cursos acorde al Organigrama.','Perfiles firmados por cargo clave.'),
 (2,'Validar licencias y soportes','Revisar hojas de vida y vencimientos de operarios y personal técnico.','Brechas identificadas.'),
 (3,'Ejecutar plan de capacitación','Programar formación técnica, SST y uso de SIGA con asistencia.','Actas y evaluación de eficacia.'),
 (4,'Socializar Política y rol','Explicar cómo cada cargo aporta a la calidad y dejar constancia firmada.','Registros 7.3 cargados en 7.5.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-07' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Depurar formatos vigentes','Revisar documentos en uso y retirar versiones viejas de PC o WhatsApp.','Lista única de formatos válidos.'),
 (2,'Codificar y registrar en 7.5','Asignar código, versión, cláusula y estado en Documentos (7.5) de SIGA.','Listado maestro al día en SIGA.'),
 (3,'Validar retención en TRD','Confirmar tiempos de conservación, respaldo y disposición final en TRD.','TRD alineada a documentos activos.'),
 (4,'Capacitar en acceso y cambios','Indicar a líderes dónde consultar vigentes y cómo solicitar cambios.','Acta breve de socialización.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-08' ON CONFLICT (plan_id,orden) DO NOTHING;
INSERT INTO iso_plan_tareas (plan_id,orden,titulo,guia_paso,criterio_cierre)
SELECT p.id,t.o,t.ti,t.gu,t.cr FROM iso_plan_implementacion p JOIN (VALUES
 (1,'Documentar soporte TI y backups','Formalizar rutina de servidores, PM2, backup_diario.sh y backup_semanal.sh.','Bitácora de respaldo verificada.'),
 (2,'Probar restauración de respaldo','Simular recuperación de base de datos o archivos para confirmar integridad.','Acta de prueba de restauración.'),
 (3,'Inventariar equipos de medición','Listar horómetros, medidores de combustible y equipos de obra aplicables.','Inventario con frecuencia de revisión.'),
 (4,'Ejecutar verificaciones','Registrar mantenimientos, ajustes o calibraciones vigentes y responsables.','Soportes vinculados en 7.5.')
) AS t(o,ti,gu,cr) ON p.codigo='IMP-09' ON CONFLICT (plan_id,orden) DO NOTHING;
