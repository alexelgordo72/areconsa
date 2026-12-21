BEGIN;

CREATE TABLE IF NOT EXISTS procesos_sig (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(10) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    categoria VARCHAR(20) NOT NULL CHECK (categoria IN ('estrategico', 'misional', 'apoyo')),
    tipo_label VARCHAR(40) NOT NULL,
    lider VARCHAR(140) NOT NULL,
    objetivo TEXT NOT NULL,
    alcance TEXT NOT NULL,
    proveedores TEXT,
    entradas TEXT,
    actividades TEXT,
    salidas TEXT,
    clientes TEXT,
    orden INT DEFAULT 1,
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cargos_organigrama (
    id SERIAL PRIMARY KEY,
    nombre_cargo VARCHAR(120) NOT NULL,
    area_padre VARCHAR(120),
    proceso_codigo VARCHAR(10) REFERENCES procesos_sig(codigo),
    es_staff BOOLEAN DEFAULT FALSE,
    orden INT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS documentos_sig (
    id SERIAL PRIMARY KEY,
    proceso_codigo VARCHAR(10) NOT NULL REFERENCES procesos_sig(codigo) ON DELETE CASCADE,
    seccion VARCHAR(20) NOT NULL CHECK (seccion IN ('REFERENCIA', 'DOCUMENTO', 'FORMATO')),
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(220) NOT NULL,
    version VARCHAR(10) DEFAULT '01',
    fecha_revision DATE DEFAULT CURRENT_DATE,
    fecha_actualizacion DATE DEFAULT CURRENT_DATE,
    lider_documento VARCHAR(140),
    entidad_emisora VARCHAR(120),
    estado VARCHAR(30) DEFAULT 'Formalizado',
    doc_relacionado VARCHAR(50),
    ruta_archivo VARCHAR(255)
);

INSERT INTO procesos_sig (codigo, nombre, categoria, tipo_label, lider, objetivo, alcance, proveedores, entradas, actividades, salidas, clientes, orden)
VALUES
('DIR', 'Direccionamiento Estratégico', 'estrategico', 'Proceso Estratégico', 'Gerente General',
 'Establecer las políticas, objetivos estratégicos, asignación de recursos y revisión del Sistema Integrado de Gestión para garantizar la sostenibilidad de Areconsa S.A.S.',
 'Aplica desde la definición de la planeación estratégica y análisis de contexto hasta la revisión por la dirección.',
 'Junta de Socios, Clientes, Entidades Regulatorias, Líderes de Proceso',
 'Necesidades y expectativas de partes interesadas, informes de gestión, indicadores, auditorías',
 'Definir política y objetivos ISO 9001:2026; asignar presupuesto; ejecutar revisión por la dirección.',
 'Plan Estratégico, Política Integral, Presupuesto Aprobado, Actas de Revisión',
 'Todos los procesos de Areconsa S.A.S. y Partes Interesadas', 1),

('GTH', 'Gestión Humana', 'estrategico', 'Proceso Estratégico', 'Coordinador(a) Gestión Humana y SST',
 'Atraer, desarrollar, fidelizar y proteger el talento humano de Areconsa S.A.S., garantizando condiciones seguras de trabajo (SST) y cumplimiento laboral.',
 'Inicia con la requisición y selección de personal administrativo y operarios de maquinaria/volquetas hasta su bienestar, SST y retiro.',
 'Gerencia General, Líderes de Proceso, ARL, EPS, Cajas de Compensación',
 'Requisiciones de personal, hojas de vida, matriz de peligros SST, novedades de nómina',
 'Selección y contratación; inducción y capacitación; gestión del SG-SST; bienestar y control de ausentismo.',
 'Personal competente, contratos formalizados, reportes SG-SST, novedades de nómina',
 'Todos los procesos de Areconsa S.A.S. y Colaboradores', 2),

('OPE', 'Gestión Operativa', 'misional', 'Proceso Misional', 'Coordinador(a) Gestión Operativa / Área de Ingeniería',
 'Planificar, ejecutar y controlar la prestación de servicios de arrendamiento de maquinaria amarilla, volquetas y ejecución de obras civiles con oportunidad y calidad.',
 'Abarca desde la cotización técnica y asignación de equipos/operarios hasta el control diario de horas máquina, viajes y entrega en obra.',
 'Clientes, Área de Ingeniería, Mantenimiento, Logística, Gestión Humana',
 'Solicitudes de cotización, órdenes de servicio, especificaciones de obra, disponibilidad de flota',
 'Programar maquinaria y volquetas; supervisar frentes de obra (Ingeniería); registrar partes diarios; validar cumplimiento.',
 'Servicios ejecutados a satisfacción, reportes de horas máquina y viajes, actas de entrega',
 'Clientes Externos, Gestión Contable y Financiero', 3),

('GCF', 'Gestión Contable y Financiero', 'apoyo', 'Proceso de Apoyo', 'Líder Gestión Contable / Revisoría Fiscal (Control)',
 'Administrar los recursos financieros, registros contables, facturación, cartera y obligaciones tributarias de Areconsa S.A.S. de manera confiable.',
 'Comprende la causación de hechos económicos, facturación de alquileres y obras, pagos a proveedores/nómina y estados financieros.',
 'Gestión Operativa, Logística, Bancos, DIAN, Revisoría Fiscal',
 'Reportes de horas aprobados, facturas de proveedores, extractos bancarios, novedades de nómina',
 'Emitir facturación electrónica; gestionar cobro de cartera; conciliar cuentas; presentar declaraciones tributarias.',
 'Estados financieros, facturas electrónicas, comprobantes de egreso, informes fiscales',
 'Gerencia General, Clientes, Proveedores, Entes de Control', 4),

('LOG', 'Logística', 'apoyo', 'Proceso de Apoyo', 'Coordinador(a) de Logística',
 'Garantizar el abastecimiento oportuno de insumos, combustibles y movilización de maquinaria pesada hacia los frentes de trabajo.',
 'Desde la programación de transporte en cama baja y suministro de ACPM en campo hasta el control documental de flota.',
 'Proveedores de Combustible y Transporte, Gestión Operativa, Almacén',
 'Programación de despachos, solicitudes de traslado de equipos, alertas de SOAT/Tecnomecánica',
 'Coordinar movilización de maquinaria; abastecer combustible en obra; controlar vigencia documental de vehículos.',
 'Equipos posicionados en obra, vales de combustible conciliados, flota con documentación al día',
 'Gestión Operativa, Mantenimiento, Gestión Contable', 5),

('MNT', 'Mantenimiento', 'apoyo', 'Proceso de Apoyo', 'Líder de Mantenimiento',
 'Asegurar la disponibilidad mecánica y confiabilidad operativa de la maquinaria amarilla y volquetas mediante mantenimiento preventivo y correctivo.',
 'Inicia con el plan de mantenimiento por horómetro/kilometraje y cubre diagnósticos, reparaciones y hojas de vida de equipos.',
 'Gestión Operativa (Reportes Preoperacionales), Almacén, Talleres Externos',
 'Horómetros semanales, reportes de fallas preoperacionales, cronograma preventivo',
 'Ejecutar rutinas preventivas; atender varadas correctivas en taller o campo; actualizar hoja de vida.',
 'Equipos operativos disponibles, órdenes de trabajo cerradas, historial de mantenimiento',
 'Gestión Operativa, Logística', 6),

('ALM', 'Almacén', 'apoyo', 'Proceso de Apoyo', 'Encargado(a) de Almacén',
 'Custodiar, controlar y despachar repuestos, herramientas, llantas y elementos de protección personal (EPP) manteniendo trazabilidad.',
 'Aplica desde la recepción y verificación de compras hasta el almacenamiento, despacho con vale firmado e inventarios.',
 'Proveedores, Gestión Contable, Mantenimiento, SST',
 'Órdenes de compra, remisiones, solicitudes de repuestos y EPP',
 'Recibir y verificar materiales; codificar y almacenar; despachar contra orden de trabajo; realizar inventarios.',
 'Repuestos y EPP entregados, kardex actualizado, actas de inventario físico',
 'Mantenimiento, Gestión Operativa, Gestión Humana (SST)', 7),

('TIC', 'Tecnología de la Información y la Comunicación', 'apoyo', 'Proceso de Apoyo', 'Líder TIC / Administrador de Sistemas',
 'Administrar la infraestructura tecnológica, redes, servidores, seguridad de la información y software (SIGA) para soportar la operación.',
 'Cubre servidores Linux/PostgreSQL, Active Directory (fs01), redes UniFi, portal app.areconsa.com.co, alertas WhatsApp y soporte.',
 'Proveedores Cloud/Telecomunicaciones, Gerencia General, Todos los Procesos',
 'Requerimientos de software/automatización, asignación de equipos de cómputo, incidentes técnicos',
 'Administrar servidores y backups; desarrollar módulos en app.areconsa.com.co; gestionar activos TIC y soporte.',
 'Plataforma SIGA operativa, alertas automáticas, respaldos verificados, actas de entrega TIC',
 'Todos los procesos de Areconsa S.A.S.', 8)
ON CONFLICT (codigo) DO NOTHING;

DELETE FROM cargos_organigrama;
INSERT INTO cargos_organigrama (nombre_cargo, area_padre, proceso_codigo, es_staff, orden) VALUES
('Gerente General', NULL, 'DIR', FALSE, 1),
('Revisoría Fiscal', 'Gerente General', 'GCF', TRUE, 2),
('Gestión Operativa', 'Gerente General', 'OPE', FALSE, 3),
('Área de Ingeniería', 'Gestión Operativa', 'OPE', FALSE, 4),
('Operarios de Equipo y Volquetas', 'Gestión Operativa', 'OPE', FALSE, 5),
('Logística', 'Gestión Operativa', 'LOG', FALSE, 6),
('Mantenimiento', 'Gestión Operativa', 'MNT', FALSE, 7),
('Gestión Contable', 'Gerente General', 'GCF', FALSE, 8),
('Auxiliar Administrativo', 'Gestión Contable', 'GCF', FALSE, 9),
('Auxiliar Contable', 'Gestión Contable', 'GCF', FALSE, 10),
('Almacén', 'Gestión Contable', 'ALM', FALSE, 11),
('Gestión Humana', 'Gerente General', 'GTH', FALSE, 12),
('Seguridad y Salud en el Trabajo (SST)', 'Gestión Humana', 'GTH', FALSE, 13),
('Líder TIC / Administrador de Sistemas', 'Gerente General', 'TIC', FALSE, 14);

INSERT INTO documentos_sig (proceso_codigo, seccion, codigo, nombre, version, fecha_revision, fecha_actualizacion, lider_documento, entidad_emisora, estado, doc_relacionado)
VALUES
('DIR', 'REFERENCIA', 'ISO-9001:2026', 'Sistema de Gestión de la Calidad - Requisitos', '01', '2026-11-15', '2026-12-01', 'Gerente General', 'ISO / ICONTEC', 'Formalizado', 'DIR-M-001'),
('DIR', 'DOCUMENTO', 'DIR-M-001', 'Manual del Sistema Integrado de Gestión Areconsa S.A.S.', '01', '2026-11-15', '2026-12-01', 'Gerente General', NULL, 'Formalizado', 'DIR-POL-001'),
('DIR', 'FORMATO', 'DIR-F-001', 'Formato Acta de Revisión por la Dirección', '01', '2026-11-20', '2026-12-05', 'Gerente General', NULL, 'Formalizado', 'DIR-M-001'),
('GTH', 'REFERENCIA', 'DEC-1072-2015', 'Decreto Único Reglamentario del Sector Trabajo (SG-SST)', '01', '2026-11-10', '2026-12-01', 'Gestión Humana', 'Ministerio del Trabajo', 'Formalizado', 'SST-PG-001'),
('GTH', 'DOCUMENTO', 'GTH-P-001', 'Procedimiento de Selección, Contratación e Inducción', '01', '2026-11-10', '2026-12-01', 'Gestión Humana', NULL, 'Formalizado', 'GTH-F-001'),
('GTH', 'DOCUMENTO', 'SST-PG-001', 'Programa de Seguridad y Salud en el Trabajo (SG-SST)', '01', '2026-11-12', '2026-12-01', 'Seguridad y Salud en el Trabajo', NULL, 'Formalizado', 'SST-F-001'),
('GTH', 'FORMATO', 'GTH-F-001', 'Formato Lista de Chequeo Ingreso y Expediente Laboral', '01', '2026-11-18', '2026-12-01', 'Gestión Humana', NULL, 'Formalizado', 'GTH-P-001'),
('GTH', 'FORMATO', 'SST-F-001', 'Formato Análisis de Trabajo Seguro (ATS) en Obra', '01', '2026-11-18', '2026-12-01', 'Seguridad y Salud en el Trabajo', NULL, 'Formalizado', 'SST-PG-001'),
('OPE', 'REFERENCIA', 'RES-40595-PESV', 'Plan Estratégico de Seguridad Vial (Operación de Volquetas)', '01', '2026-11-15', '2026-12-01', 'Gestión Operativa', 'Ministerio de Transporte', 'Formalizado', 'OPE-P-001'),
('OPE', 'DOCUMENTO', 'OPE-P-001', 'Procedimiento de Arrendamiento de Maquinaria y Control de Obra', '01', '2026-11-15', '2026-12-01', 'Gestión Operativa', NULL, 'Formalizado', 'OPE-F-001'),
('OPE', 'DOCUMENTO', 'OPE-I-001', 'Instructivo de Operación Segura de Volquetas y Maquinaria Amarilla', '01', '2026-11-15', '2026-12-01', 'Área de Ingeniería', NULL, 'Formalizado', 'OPE-F-002'),
('OPE', 'FORMATO', 'OPE-F-001', 'Formato Reporte Diario de Horas Máquina y Viajes de Volqueta', '01', '2026-11-20', '2026-12-01', 'Operarios de Equipo y Volquetas', NULL, 'Formalizado', 'OPE-P-001'),
('OPE', 'FORMATO', 'OPE-F-002', 'Formato Inspección Preoperacional Diaria de Equipo', '01', '2026-11-20', '2026-12-01', 'Operarios de Equipo y Volquetas', NULL, 'Formalizado', 'OPE-I-001'),
('GCF', 'REFERENCIA', 'NIIF-PYMES', 'Normas Internacionales de Información Financiera para PYMES', '01', '2026-11-10', '2026-12-01', 'Gestión Contable', 'CTCP', 'Formalizado', 'GCF-P-001'),
('GCF', 'DOCUMENTO', 'GCF-P-001', 'Procedimiento de Facturación, Cartera y Tesorería', '01', '2026-11-10', '2026-12-01', 'Gestión Contable', NULL, 'Formalizado', 'GCF-F-001'),
('GCF', 'FORMATO', 'GCF-F-001', 'Formato Solicitud de Pago y Legalización de Anticipos', '01', '2026-11-15', '2026-12-01', 'Auxiliar Contable', NULL, 'Formalizado', 'GCF-P-001'),
('LOG', 'REFERENCIA', 'LEY-769-CNT', 'Código Nacional de Tránsito y Transporte de Carga', '01', '2026-11-12', '2026-12-01', 'Logística', 'MinTransporte', 'Formalizado', 'LOG-P-001'),
('LOG', 'DOCUMENTO', 'LOG-P-001', 'Procedimiento de Movilización de Maquinaria y Suministro de Combustible', '01', '2026-11-12', '2026-12-01', 'Logística', NULL, 'Formalizado', 'LOG-F-001'),
('LOG', 'FORMATO', 'LOG-F-001', 'Formato Orden de Movilización y Control de ACPM', '01', '2026-11-20', '2026-12-01', 'Logística', NULL, 'Formalizado', 'LOG-P-001'),
('MNT', 'REFERENCIA', 'MANUAL-OEM', 'Manuales Técnicos de Fabricantes (CAT, Komatsu, Kenworth)', '01', '2026-11-14', '2026-12-01', 'Mantenimiento', 'Fabricantes OEM', 'Formalizado', 'MNT-P-001'),
('MNT', 'DOCUMENTO', 'MNT-P-001', 'Procedimiento de Mantenimiento Preventivo y Correctivo de Flota', '01', '2026-11-14', '2026-12-01', 'Mantenimiento', NULL, 'Formalizado', 'MNT-F-001'),
('MNT', 'FORMATO', 'MNT-F-001', 'Formato Orden de Trabajo de Mantenimiento y Hoja de Vida Equipo', '01', '2026-11-18', '2026-12-01', 'Mantenimiento', NULL, 'Formalizado', 'MNT-P-001'),
('ALM', 'REFERENCIA', 'ISO-9001-8.5.4', 'Preservación y Control de Existencias en Almacén', '01', '2026-11-14', '2026-12-01', 'Almacén', 'ISO / ICONTEC', 'Formalizado', 'ALM-P-001'),
('ALM', 'DOCUMENTO', 'ALM-P-001', 'Procedimiento de Recepción, Custodia y Despacho de Almacén', '01', '2026-11-14', '2026-12-01', 'Almacén', NULL, 'Formalizado', 'ALM-F-001'),
('ALM', 'FORMATO', 'ALM-F-001', 'Formato Vale de Salida de Repuestos, Herramientas y EPP', '01', '2026-11-18', '2026-12-01', 'Almacén', NULL, 'Formalizado', 'ALM-P-001'),
('TIC', 'REFERENCIA', 'ISO-27001:2022', 'Seguridad de la Información, Ciberseguridad y Protección de Privacidad', '01', '2026-11-18', '2026-12-05', 'Líder TIC', 'ISO / ICONTEC', 'Formalizado', 'TIC-P-001'),
('TIC', 'DOCUMENTO', 'TIC-P-001', 'Procedimiento de Gestión de Activos TIC, Respaldos y Soporte Técnico', '01', '2026-11-18', '2026-12-05', 'Líder TIC', NULL, 'Formalizado', 'TIC-F-001'),
('TIC', 'FORMATO', 'TIC-F-001', 'Formato Entrega de Equipos de Cómputo y Telecomunicaciones (ISO 9001:2026)', '01', '2026-11-18', '2026-12-05', 'Líder TIC', NULL, 'Formalizado', 'TIC-P-001'),
('TIC', 'FORMATO', 'TIC-F-002', 'Bitácora de Copias de Seguridad y Disponibilidad de Servidores', '01', '2026-11-25', '2026-12-05', 'Líder TIC', NULL, 'Formalizado', 'TIC-P-001')
ON CONFLICT (codigo) DO NOTHING;

COMMIT;
