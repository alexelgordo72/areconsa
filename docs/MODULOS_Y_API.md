# Inventario Completo de Módulos, Pantallas y API — ARECONSA System

Documento complementario de `README.md` (rama `feat/siga-iso9001`). Refleja los **25 módulos** visibles en el menú lateral de **SIGA Integrado**, las pantallas en `frontend/areconsa/` (`8,007` LOC), las rutas en `backend/routes/` (`25` archivos, `4,698` LOC) y las **70 tablas** en `areconsadb_dev` (`1,552` filas).

## 1. Bloque 1 del menú — Gestión Documental (ISO 9001) (6 módulos)

| Módulo | Pantalla | API / Fuente | Tablas (filas) | Cláusula |
| :--- | :--- | :--- | :--- | :---: |
| **Red de Procesos** | `siga.html` | `/api/sig` | `procesos_sig` (8) | 4.4 |
| **Caracterización Proceso** | `siga.html` | `/api/sig` | `procesos_sig` (8) | 4.4 |
| **Documentos del SIG** | `siga.html` | `/api/sig` | `documentos_sig` (29) | 7.5 |
| **Organigrama y Cargos** | `siga.html` | `/api/gestion-humana` | `cargos_organigrama` (14) | 5.3 |
| **Tablas de Retención (TRD)** | `siga.html` | `/api/documentos-iso` | `documentos_iso` (5) | 7.5 |
| **Auditoría ISO 9001:2026** | `siga.html` | `/api/iso` + `/api/analytics` | `iso_*` (223), `ml_*` (546), `ia_analysis_runs` (4), `export_log` (3) | 4–10 |

## 2. Bloque 2 del menú — Módulos Operativos (19 módulos)

| Módulo | Pantalla | API / Archivo | Tablas (filas) | Cláusula |
| :--- | :--- | :--- | :--- | :---: |
| **Dashboard y Flota** | `dashboard.html` | `/api/equipos`, `/api/documentos/equipo/:id` | `equipos` (25), `documentos_equipo` (50) | 7.1.3 / 8.5.1 |
| **Combustible / Gasolina** | `combustible.html` | `/api/combustible` (`777` LOC, `÷ 3.785411784`) | 11 tablas `combustible_*` / `tipos_*` / `auditoria_recibos` (249) | 7.1.5 / 8.5 |
| **Gestor Documental** | `dashboard.html` | `/api/documentos/*` (`documentos.js` aux.) | `documentos_equipo` (50), `documentos_empleado` (0) | 7.5 |
| **Gestión Operativa** | `gestion_operativa.html` | `gestionOperativa.js` (494 LOC, aux.) | `proyectos` (2), `actividades_proyecto` (5), `recibos_obra` (2) | 8.1 / 8.5 |
| **Mantenimientos** | `dashboard.html` | `/api/mantenimientos` | `mantenimientos*` (0), `fotos_mantenimiento` (0) | 7.1.3 / 8.5 |
| **Órdenes de Trabajo** | `dashboard.html` | `/api/ordenes-trabajo` | `ordenes_trabajo` (10) | 8.5 |
| **Cotizaciones** | `dashboard.html` | `/api/cotizaciones` | `cotizaciones` (0) | 8.2 |
| **Inventario / Almacén** | `dashboard.html` | `/api/inventario/*` | `repuestos` (5), `categorias_repuestos` (8), `movimientos_inventario` (1) | 8.5 |
| **Empleados** | `dashboard.html` | `/api/empleados` | `empleados` (3), `documentos_empleado` (0) | 7.2 |
| **Extintores (QR)** | `extintores.html` + `extintor-qr.html` | `/api/extintores` (`355` LOC) | `extintores*` (0) | 7.1.3 / SST |
| **Gestión Humana (Trámites)** | `dashboard.html` | `/api/gestion-humana` (`535` LOC) | `cargos_organigrama` (14), `empleados` (3) | 7.2 / 7.3 |
| **Permisos de Acceso** | `dashboard.html` | `/api/permisos-app` (`136` LOC) | `usuarios` (3) | 7.1.3 / Seg. |
| **Alertas Vencimientos** | `dashboard.html` | `/api/alertas` (`303` LOC) | `documentos_equipo` (50) | 8.5.1 |
| **Alertas SMS / WhatsApp** | `alertas-sms.html` | `/api/alertas` + `alertas_lunes.js` | `sms_envios_log` (15), `destinatarios_alertas` (1) | 8.5.1 / 9.1 |
| **Centros de Costo** | `dashboard.html` | `/api/centros-costo` | `centros_costo` (10) | 9.1 / GCF |
| **Clientes** | `dashboard.html` | `/api/clientes` | `clientes` (0) | 8.2 |
| **Proveedores** | `dashboard.html` | `/api/proveedores` | `proveedores` (3), `maestro_proveedores` (5) | 8.4 |
| **Reportes** | `dashboard.html` / `siga.html` | `/api/combustible/reporte/excel` + `/api/analytics/*` | `export_log` (3), `ml_model_runs` (5) | 9.1 / 7.5 |
| **Usuarios** | `dashboard.html` | `/api/usuarios` | `usuarios` (3) | 7.1.3 / Seg. |

## 3. Superficie API y utilidades backend

* **Routers montados en `server.js` (8):** `/api/combustible`, `/api/alertas`, `/api/extintores`, `/api/sig`, `/api/gestion-humana`, `/api/permisos-app`, `/api/iso`, `/api/analytics`.
* **Endpoints inline en `server.js` (22):** `POST /api/auth/login`, `GET /api/health`, `GET /api/equipos`, `GET /api/centros-costo`, `GET /api/clientes`, `GET /api/mantenimientos`, `GET|PUT|DELETE /api/documentos/equipo/:id`, `PUT /api/documentos/empleado/:id`, `GET /api/empleados`, `GET /api/empleados/:id/documentos`, `GET /api/documentos-iso`, `GET /api/combustible/tipos`, `GET /api/combustible/resumen`, `GET /api/ordenes-trabajo`, `GET /api/cotizaciones`, `GET /api/inventario/{repuestos|stock|categorias}`, `GET /api/usuarios`, `GET /api/proveedores`.
* **Rutas en `backend/routes/` no montadas en `server.js` (17):** `actividades.js`, `auth.js`, `centrosCosto.js`, `clientes.js`, `cotizaciones.js`, `documentos.js`, `documentosISO.js`, `empleados.js`, `equipos.js`, `fotos.js`, `gestionOperativa.js`, `inventario.js`, `mantenimientos.js`, `ordenesTrabajo.js`, `proveedores.js`, `reportes.js`, `usuarios.js`.
* **Middlewares (`backend/middleware/`):** `auth.js`, `cors.js`, `roles.js`, `upload.js`.
* **Utilidades (`backend/utils/`):** `cronJobs.js`, `database.js`, `email.js`, `emailService.js`, `isoAuditContext.js`, `logger.js`, `smsService.js`, `verificarAlertasSMS.js`, `whatsapp.js`.
