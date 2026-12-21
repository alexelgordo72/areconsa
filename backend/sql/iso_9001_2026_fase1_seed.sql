UPDATE iso_plan_implementacion SET
  objetivo_simple = 'Identificar qué exige ISO 9001 y qué ya controla ARECONSA en SIGA.',
  pregunta_auditor = '¿Cómo definieron su punto de partida y brechas iniciales?',
  modulo_siga = 'docs'
WHERE codigo = 'IMP-01';

UPDATE iso_plan_implementacion SET
  objetivo_simple = 'Evaluar entorno, clima en obra y partes interesadas de ARECONSA.',
  pregunta_auditor = '¿Cómo consideran el cambio climático y los requisitos de clientes y entes?',
  modulo_siga = 'risks'
WHERE codigo = 'IMP-02';

UPDATE iso_plan_implementacion SET
  objetivo_simple = 'Fijar alcance, política, objetivos y líderes de los 8 procesos.',
  pregunta_auditor = '¿Cuál es el alcance exacto y cómo conoce el equipo la Política de Calidad?',
  modulo_siga = 'docs'
WHERE codigo = 'IMP-03';

INSERT INTO iso_plan_tareas (plan_id, orden, titulo, guia_paso, criterio_cierre)
SELECT p.id, t.o, t.ti, t.gu, t.cr FROM iso_plan_implementacion p
JOIN (VALUES
 (1, 'Inventariar formatos externos', 'Listar Excel, Word, papel o WhatsApp usados en flota, combustible, compras y GH.', 'Inventario con proceso, responsable y uso.'),
 (2, 'Comparar controles en SIGA', 'Revisar qué registros viven hoy en SIGA (combustible, operarios, TRD, documentos).', 'Tabla: En SIGA / Externo / No existe.'),
 (3, 'Calificar capítulos 4 al 10', 'Evaluar cada numeral como Cumple, Parcial o No existe con evidencia real.', 'Gap Analysis con % inicial real.'),
 (4, 'Aprobar prioridades con Gerencia', 'Cargar informe en Documentos (7.5) y fijar reunión semanal de 30 min.', 'Código 7.5 vinculado en IMP-01.')
) AS t(o, ti, gu, cr) ON p.codigo = 'IMP-01'
ON CONFLICT (plan_id, orden) DO NOTHING;

INSERT INTO iso_plan_tareas (plan_id, orden, titulo, guia_paso, criterio_cierre)
SELECT p.id, t.o, t.ti, t.gu, t.cr FROM iso_plan_implementacion p
JOIN (VALUES
 (1, 'Elaborar matriz DOFA', 'Listar fortalezas, debilidades, oportunidades y amenazas reales de ARECONSA.', 'DOFA revisado con líderes de proceso.'),
 (2, 'Analizar PESTEL y clima', 'Incluir lluvias, derrumbes, combustible, normas laborales y tecnología.', 'Impacto climático evaluado (4.1).'),
 (3, 'Mapear partes interesadas', 'Definir clientes, operarios, proveedores, socios y entes regulatorios.', 'Tabla con requisitos y seguimiento.'),
 (4, 'Publicar matrices 4.1 y 4.2', 'Subir a Documentos (7.5) y pasar riesgos críticos a la pestaña Riesgos (6.1).', 'Códigos 7.5 vinculados en IMP-02.')
) AS t(o, ti, gu, cr) ON p.codigo = 'IMP-02'
ON CONFLICT (plan_id, orden) DO NOTHING;

INSERT INTO iso_plan_tareas (plan_id, orden, titulo, guia_paso, criterio_cierre)
SELECT p.id, t.o, t.ti, t.gu, t.cr FROM iso_plan_implementacion p
JOIN (VALUES
 (1, 'Redactar y aprobar Alcance', 'Precisar alquiler de maquinaria y obras; justificar si aplica excluir 8.3.', 'Alcance aprobado por Gerencia.'),
 (2, 'Firmar Política de Calidad', 'Redacción clara enfocada en flota, control en SIGA, cliente y mejora.', 'Política firmada en Documentos (7.5).'),
 (3, 'Definir Objetivos de Calidad', 'Asignar meta, indicador, responsable, plazo y fuente en SIGA (6.2).', 'Tabla de objetivos alineada a Política.'),
 (4, 'Formalizar líderes y roles', 'Emitir acta de responsables de los 8 procesos acorde al Organigrama.', 'Acta firmada y socializada.')
) AS t(o, ti, gu, cr) ON p.codigo = 'IMP-03'
ON CONFLICT (plan_id, orden) DO NOTHING;
