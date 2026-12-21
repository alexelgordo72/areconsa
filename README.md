# ARECONSA System — Gestión Operativa, SIGA ISO 9001:2026, ML e IA

![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12%20FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-70%20tablas-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![PM2](https://img.shields.io/badge/PM2-3%20procesos-2B037A?style=flat-square&logo=pm2&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Tunnel-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![ISO](https://img.shields.io/badge/ISO-9001%3A2026%20%7C%20GO--PRD--001-0F172A?style=flat-square)

Plataforma web, API REST y motor analítico para **ARECONSA S.A.S.** enfocada en trazabilidad operativa, **estandarización ISO 9001:2026** (combustible bidón/tina y EDS, flota, mantenimiento, extintores QR, gestión humana, obras, compras y control documental) y **analítica con Machine Learning explicable e IA auditable**.

> **Rama activa:** `feat/siga-iso9001` · **Commits recientes:** `2663527` · `dc89584` · `6d8df47` · `854ea1d`  
> **Principio rector:** PostgreSQL/SIGA es la **única fuente de verdad**; Excel y PDF actúan como **salidas controladas de consulta** (Cláusula `7.5`).

| Métrica del sistema (`Are-Server-Lubuntu`) | Valor |
| :--- | :--- |
| Código medido (`backend` + `frontend/areconsa` + `analytics/app`) | **14,524 LOC** (`5,983` BE · `8,007` FE · `534` Python) |
| Base de datos `areconsadb_dev` | **70 tablas** (`59` op./ISO · `6` analíticas · `5` `bak_*`) · **1,552 filas** |
| Procesos PM2 activos | **3** (`frontend` `:8081` · `backend-dev` `:8083` · `analytics` `127.0.0.1:8090`) |
| Endpoints declarados en `backend/server.js` | **22** inline + **8** routers `/api/*` (`+17` archivos aux. en `backend/routes/`) |
| Scripts SQL en `backend/sql/` | **15** (SIG, ISO base, analítica, fases 1–6, plan 18/72 y saneamientos) |
| Factor metrológico combustible (`7.1.5`) | **`3.785411784 lt/gal`** (reemplaza `3.78`) |
| Piloto ML `comb_ml_n1` (Runs `#1 → #5`) | **`165 → 29` alertas** (`−136`, **`−82.4%`**) · `541` predicciones históricas |

---

## Tabla de Contenido

1. [Arquitectura de Infraestructura](#1-arquitectura-de-infraestructura)
2. [Inventario Completo de Módulos, Pantallas y API](#2-inventario-completo-de-módulos-pantallas-y-api)
3. [Flujo Transaccional: Combustible y Operarios (GO-PRD-001)](#3-flujo-transaccional-combustible-y-operarios-go-prd-001)
4. [Modelo Entidad-Relación y Mapa de las 70 Tablas](#4-modelo-entidad-relación-y-mapa-de-las-70-tablas)
5. [Estructura del Repositorio y Operación PM2](#5-estructura-del-repositorio-y-operación-pm2)
6. [Módulo Nativo ISO 9001:2026 y Fases 1–6 en SIGA](#6-módulo-nativo-iso-90012026-y-fases-16-en-siga)
7. [Motor de Machine Learning (N0–N3) y Evolución Runs #1–#5](#7-motor-de-machine-learning-n0n3-y-evolución-runs-15)
8. [Auditoría Forense de Combustible (6 Libros Excel)](#8-auditoría-forense-de-combustible-6-libros-excel)
9. [Procesadores de IA Auditable y Privacidad (Ley 1581/2012)](#9-procesadores-de-ia-auditable-y-privacidad-ley-15812012)
10. [Exportaciones Controladas (.xlsx / .pdf) y Endpoints Analíticos](#10-exportaciones-controladas-xlsx--pdf-y-endpoints-analíticos)
11. [Roadmap de Ingeniería de Datos e IA](#11-roadmap-de-ingeniería-de-datos-e-ia)
12. [Autoría](#12-autoría)

---

## 1. Arquitectura de Infraestructura

![Arquitectura Integral ARECONSA SIGA + ISO 9001:2026 + ML/IA](docs/images/01_arquitectura_siga_iso_ml_ia.png)

> El tráfico externo entra por **Cloudflare Edge → Cloudflare Tunnel → Reverse Proxy** hacia `areconsa-frontend` (`:8081`) y `areconsa-backend-dev` (`:8083`). El microservicio Python **`areconsa-analytics`** escucha solo en **`127.0.0.1:8090`** detrás del proxy JWT de Node.js (`/api/analytics/*`).

```mermaid
flowchart TB
    U["Usuario Web"] --> CF["Cloudflare Edge (HTTPS)"]
    CF --> TUN["Cloudflare Tunnel (cloudflared)"]
    TUN --> NGX["Reverse Proxy (80 / 443)"]
    NGX --> FE["PM2 #1 · areconsa-frontend (:8081)"]
    NGX --> BE["PM2 #2 · areconsa-backend-dev (:8083)"]
    FE -.->|"fetch + Bearer JWT"| BE
    BE -->|"X-Internal-Token + X-User"| AN["PM2 #3 · areconsa-analytics (127.0.0.1:8090)"]
    BE --> PG[("PostgreSQL areconsadb_dev · 70 tablas")]
    AN -->|"SELECT op. (sin usuarios) / R/W analítica"| PG
    AN -.->|"Opcional · Ley 1581"| LLM["LLM externo (none activo)"]
    BE --> COM["Twilio WhatsApp · SMS · Email"]
    PG --> BK["Backups (.sql.gz + bak_*_20261221)"]
```

---

## 2. Inventario Completo de Módulos, Pantallas y API

![Volumen real de código: Backend, Frontend y Analytics](docs/images/05_mapa_modulos_loc.png)

### 2.1 Módulos funcionales principales

| Módulo | Ruta / Archivo clave | Capacidades clave |
| :--- | :--- | :--- |
| **Combustible** | `/api/combustible` (`combustible.js`, `777` LOC) | Cuadre diario (`GO-FOR-005`), **litros → galones (`/ 3.785411784`)**, EDS, Kardex (`GO-FOR-004`), talonarios, solicitudes y Excel. |
| **Gestión Humana** | `/api/gestion-humana` (`gestionHumana.js`, `535` LOC) | Organigrama (`14` cargos), empleados, perfiles, documentos GH y soporte operativo. |
| **Gestión Operativa** | `gestionOperativa.js` (`494` LOC, *aux. en `routes/`*) + `gestion_operativa.html` | Proyectos, actividades de obra, recibos de obra, órdenes de trabajo (`10` activas) y seguimiento de equipos. |
| **Auditoría ISO 9001** | `/api/iso` (`iso.js`, `368` LOC) + `siga.html` (`1,227` LOC) | Bitácora (`iso_audit_log`), Documentos (`7.5`), Riesgos con clima (`6.1`), NC (`10.2`) y Plan `18` hitos / `72` pasos. |
| **Extintores y SST** | `/api/extintores` (`extintores.js`, `355` LOC) + `extintor-qr.html` | Control de extintores, movimientos, recargas y consulta por código QR. |
| **Alertas y Mensajería** | `/api/alertas` (`alertas.js`, `303` LOC) + `alertas-sms.html` | Cron semanal de vencimientos por **WhatsApp Twilio** (lunes `08:00 COT`, `alertas_lunes.js`), SMS (`sms_envios_log`), email y `alertas_cumpleanos.js` (`destinatarios vía .env`). |
| **SIG y Permisos** | `/api/sig` (`sig.js`) · `/api/permisos-app` (`permisosApp.js`) | Mapa de `8` procesos SIG, `29` documentos SIG y permisos de acceso por aplicación. |
| **Analítica / ML / IA** | `/api/analytics/*` (`analytics.js`, `155` LOC) + `analytics/app/` | Anomalías `comb_ml_n1 v1.1`, 3 procesadores IA auditables (`BORRADOR`→`APROBADO`/`DESCARTADO`) y exportes `.xlsx`/`.pdf` con SHA-256. |
| **Catálogos y Core** | Inline en `server.js` + `routes/` auxiliares | Auth JWT, equipos (`25`), documentos flota (`50`), empleados (`3`), centros de costo (`10`), clientes, cotizaciones, mantenimientos, proveedores, inventario y usuarios. |

### 2.2 Pantallas `frontend/areconsa/` (`8,007` LOC)

| Archivo | LOC | Rol |
| :--- | :---: | :--- |
| `dashboard.html` | `4,002` | Contenedor SPA principal operativo |
| `combustible.html` | `1,365` | ISO `GO-PRD-001`, cuadres/despachos (`÷ 3.785411784`) y modal `+ Nuevo Operario` |
| `siga.html` | `1,227` | Centro nativo ISO 9001:2026 + pestaña `Analítica / ML` + revisión humana IA |
| `gestion_operativa.html` | `775` | Gestión de obras, actividades y flota en campo |
| `extintores.html` *(+ `frontend/extintor-qr.html`)* | `342` | Control SST y lectura QR de extintores |
| `alertas-sms.html` | `173` | Monitoreo de envíos SMS y destinatarios |
| `login.html` / `index.html` *(+ `dashboard_temp.html`: `0`)* | `73` / `50` | Acceso autenticado JWT |

### 2.3 Superficie API en `backend/server.js` (`30` declaraciones `/api`)

* **Routers montados (`8`):** `/api/combustible`, `/api/alertas`, `/api/extintores`, `/api/sig`, `/api/gestion-humana`, `/api/permisos-app`, `/api/iso`, `/api/analytics`.
* **Endpoints directos en `server.js` (`22`):** `POST /api/auth/login`, `GET /api/health`, `GET /api/equipos`, `GET /api/centros-costo`, `GET /api/clientes`, `GET /api/mantenimientos`, `GET|PUT|DELETE /api/documentos/equipo/:id`, `PUT /api/documentos/empleado/:id`, `GET /api/empleados`, `GET /api/empleados/:id/documentos`, `GET /api/documentos-iso`, `GET /api/combustible/tipos`, `GET /api/combustible/resumen`, `GET /api/ordenes-trabajo`, `GET /api/cotizaciones`, `GET /api/inventario/{repuestos|stock|categorias}`, `GET /api/usuarios`, `GET /api/proveedores`.
* **Archivos en `backend/routes/` no montados en `server.js` (`17`):** `actividades.js`, `auth.js`, `centrosCosto.js`, `clientes.js`, `cotizaciones.js`, `documentos.js`, `documentosISO.js`, `empleados.js`, `equipos.js`, `fotos.js`, `gestionOperativa.js`, `inventario.js`, `mantenimientos.js`, `ordenesTrabajo.js`, `proveedores.js`, `reportes.js`, `usuarios.js`.
* **Middlewares (`backend/middleware/`):** `auth.js`, `cors.js`, `roles.js`, `upload.js`.
* **Utilidades (`backend/utils/`):** `cronJobs.js`, `database.js`, `email.js`, `emailService.js`, `isoAuditContext.js`, `logger.js`, `smsService.js`, `verificarAlertasSMS.js`, `whatsapp.js`.

---

## 3. Flujo Transaccional: Combustible y Operarios (`GO-PRD-001`)

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operador
    participant UI as combustible.html
    participant API as Express API (:8083)
    participant DB as PostgreSQL

    Op->>UI: Abre Combustible (ISO GO-PRD-001)
    UI->>API: GET /combustible/catalogos + /empleados (JWT)
    API->>DB: Consulta equipos, máquinas y empleados
    DB-->>API: Registros ordenados
    API-->>UI: Pobla Responsable y Operarios

    opt Alta rápida (+ Nuevo Operario)
        Op->>UI: Nombres, Apellidos, Cédula o TEMP, Cargo
        UI->>API: POST /api/empleados
        API->>DB: INSERT INTO empleados RETURNING *
        DB-->>API: HTTP 201
        API-->>UI: Refresca dropdowns al instante
    end

    Op->>UI: Registra contador y despachos (L / 3.785411784)
    UI->>API: POST /api/combustible/cuadres
    API->>DB: Transacción ACID (Cuadre + Despachos + Bidón)
    DB-->>API: Commit OK
```

---

## 4. Modelo Entidad-Relación y Mapa de las 70 Tablas

El DDL base sin datos sensibles está en [docs/schema.sql](docs/schema.sql).

![Mapa PostgreSQL: 70 tablas y 1,552 filas por dominio](docs/images/06_mapa_70_tablas_pg.png)

| Dominio | Tablas | Con datos / Vacías | Filas | Tablas principales (conteo real en `areconsadb_dev`) |
| :--- | :---: | :---: | :---: | :--- |
| **ISO 9001 & SIG** | `10` | `10 / 0` | `367` | `iso_audit_log` (`120`), `logs_iso` (`102`), `iso_plan_tareas` (`72`), `documentos_sig` (`29`), `iso_plan_implementacion` (`18`), `procesos_sig` (`8`), `iso_documentos_control` (`6`), `documentos_iso` (`5`), `iso_riesgos_oportunidades` (`4`), `iso_no_conformidades` (`3`) |
| **Analítica / ML / IA** | `6` | `4 / 2` | `553` | `ml_predictions` (`541`), `ml_model_runs` (`5`), `ia_analysis_runs` (`4`), `export_log` (`3`), `staging_excel_lotes` (`0`), `staging_excel_filas` (`0`) |
| **Combustible** | `11` | `8 / 3` | `249` | `combustible_bidon_despachos` (`107`), `combustible_bidon_movimientos` (`67`), `combustible_bidon_cuadres` (`35`), `combustible_talonarios` (`15`), `combustible_maquinas` (`13`), `combustible_responsables` (`4`), `tipos_combustible` (`4`), `auditoria_recibos` (`4`) |
| **Flota, Mant. y Ext.** | `10` | `2 / 8` | `75` | `documentos_equipo` (`50`), `equipos` (`25`); *vacías:* `mantenimientos*`, `fotos_mantenimiento`, `registro_uso_equipos`, `extintores*` |
| **Obras, Proy. y OT** | `11` | `9 / 2` | `55` | `plantillas_actividades` (`13`), `ordenes_trabajo` (`10`), `centros_costo` (`10`), `maestro_actividades_obra` (`7`), `actividades_proyecto` (`5`), `actividad_equipos` (`3`), `catalogo_actividades` (`3`), `proyectos` (`2`), `recibos_obra` (`2`) |
| **Inv., Compras y Com.** | `9` | `6 / 3` | `38` | `maestro_materiales` (`16`), `categorias_repuestos` (`8`), `maestro_proveedores` (`5`), `repuestos` (`5`), `proveedores` (`3`), `movimientos_inventario` (`1`); *vacías:* `clientes`, `cotizaciones`, `proyecto_ordenes_compra` |
| **GH, Usuarios y Alertas** | `8` | `5 / 3` | `36` | `sms_envios_log` (`15`), `cargos_organigrama` (`14`), `empleados` (`3`), `usuarios` (`3`), `destinatarios_alertas` (`1`); *vacías:* `documentos_empleado`, `alertas`, `notificaciones_leidas` |
| **Respaldos `bak_*`** | `5` | `5 / 0` | `179` | `bak_despachos_gal_20261221` (`96`), `bak_despachos_etl_20261221` (`38`), `bak_cuadres_gal_20261221` (`35`), `bak_despachos_fechas_20261221` (`7`), `bak_cuadres_fechas_20261221` (`3`) |

```mermaid
erDiagram
    EMPLEADOS ||--o{ USUARIOS : "autentica"
    EMPLEADOS ||--o{ DOCUMENTOS_EMPLEADO : "posee"
    EMPLEADOS ||--o{ ACTIVIDAD_EQUIPOS : "opera"
    EMPLEADOS ||--o{ RECIBOS_OBRA : "firma"
    ISO_PLAN_IMPLEMENTACION ||--o{ ISO_PLAN_TAREAS : "contiene (18/72)"
    ML_MODEL_RUNS ||--o{ ML_PREDICTIONS : "genera (5/541)"
    STAGING_EXCEL_LOTES ||--o{ STAGING_EXCEL_FILAS : "carga"
```

---

## 5. Estructura del Repositorio y Operación PM2

```text
areconsa-system-dev/
├── .gitignore                                # Excluye uploads/, respaldos/, .env, .venv/, artifacts/
├── README.md                                 # Documentación técnica integral (este archivo)
├── docs/
│   ├── schema.sql                            # DDL limpio sin datos sensibles
│   └── images/                               # 6 gráficas PNG generadas para GitHub
├── analytics/                                # Microservicio Python 3.12 / FastAPI (127.0.0.1:8090)
│   ├── .gitignore · requirements.txt
│   └── app/{adapter,ai_processors,config,db,exporters,main,ml_combustible,privacy}.py
├── backend/                                  # API Node v22 / Express (:8083 · 5,983 LOC)
│   ├── server.js · alertas_lunes.js · alertas_cumpleanos.js
│   ├── middleware/{auth,cors,roles,upload}.js
│   ├── utils/{cronJobs,database,email,emailService,isoAuditContext,logger,smsService,verificarAlertasSMS,whatsapp}.js
│   ├── routes/ (25 archivos · 4,698 LOC)
│   └── sql/ (15 scripts: 01_sig, iso_base, analytics_schema, fase1..6, plan, saneamientos)
└── frontend/
    ├── extintor-qr.html                      # Consulta QR de extintores
    └── areconsa/ (9 HTML · 8,007 LOC)
```

### Operación PM2 (`Are-Server-Lubuntu` · `4 vCPU` · `7.6 GiB RAM`)

```bash
sudo pm2 status
sudo pm2 restart areconsa-frontend areconsa-backend-dev areconsa-analytics
sudo pm2 logs areconsa-backend-dev --lines 20 --nostream
```

* **`alertas_lunes.js`** corre por `node-cron` (`0 8 * * 1`, `America/Bogota`). Los teléfonos de respaldo viven exclusivamente en `backend/.env` (`ALERTAS_WHATSAPP_DESTINATARIOS`, `ALERTAS_CUMPLE_DESTINATARIOS`).

---

## 6. Módulo Nativo ISO 9001:2026 y Fases 1–6 en SIGA

Integración nativa en `frontend/areconsa/siga.html` conectada a `/api/iso/` con JWT (`localStorage.token`) y auditoría automática vía `backend/utils/isoAuditContext.js` + `fn_iso_audit_trigger()`.

```mermaid
flowchart TD
    subgraph UI["Portal SIGA (siga.html)"]
        NAV["switchModule('iso9001')"] --> SEC["#iso9001NativeSection"]
        SEC --> TABS["Bitácora · 7.5 · 6.1 · 10.2 · Plan · Analítica/ML"]
    end
    subgraph API["Backend (:8083)"]
        ISO["routes/iso.js"] --> CTX["utils/isoAuditContext.js"]
        AN["routes/analytics.js"] --> PY["areconsa-analytics (:8090)"]
    end
    DB[("PostgreSQL areconsadb_dev")]
    TABS -->|"Bearer JWT"| ISO & AN
    CTX & PY --> DB
```

| Capítulo | Alcance en SIGA | Estado actual |
| :--- | :--- | :--- |
| **4. Contexto** | Mapa de `8` procesos y caracterización | Operativo (falta `4.1` DOFA/PESTEL y `4.2`) |
| **5. Liderazgo** | `POL-SGC-01` y `14` cargos en organigrama | Parcial (firma/difusión + actas líderes) |
| **6.1 Riesgos** | Pestaña **Riesgos (6.1)** → `/api/iso/riesgos-oportunidades` (`4` activos, `1` clima) | **Operativo** *(corregido bug `rows.items`)* |
| **7.5 Docs** | TRD, `29` docs SIG y `6` docs `VIGENTE` en `iso_documentos_control` | Operativo *(falta enlazar `ruta_evidencia`)* |
| **9.2 Auditoría** | Bitácora filtrable (`/api/iso/audit-log`, `120` eventos) + Pre-Auditor IA | Operativo |
| **10.2 NC** | `NC-2026-001` (flota), `NC-2026-002` (bidón), `NC-2026-003` (`7.5.3`) | Operativo (todas `ABIERTA`) |

### Fases cargadas en `iso_plan_implementacion` (`18` hitos / `72` pasos · `iso_9001_2026_fase1..6_seed.sql`)

1. **Fase 1 (`fase1_seed.sql`):** Diagnóstico de brechas frente a ISO 9001 y estado real en SIGA.
2. **Fase 2 (`fase2_seed.sql`):** Entradas, actividades, salidas y controles de los `8` procesos.
3. **Fase 3 (`fase3_seed.sql`):** Personal competente, licencias vigentes y conciencia de calidad.
4. **Fase 4 (`fase4_seed.sql`):** Claridad comercial desde cotización hasta orden y cambios de obra.
5. **Fase 5 (`fase5_seed.sql`):** Percepción del cliente, indicadores, encuestas y bitácora.
6. **Fase 6 (`fase6_seed.sql`):** Preparación para auditoría externa sin pendientes críticos.

---

## 7. Motor de Machine Learning (N0–N3) y Evolución Runs #1–#5

![Pipelines de Machine Learning N0-N3 e IA Auditable](docs/images/03_pipeline_ml_e_ia.png)

| Nivel | Estado | Método | Compuerta (`min_rows`) | Cláusula |
| :---: | :---: | :--- | :--- | :--- |
| **N0** | **Activo** | Forense determinístico (ETL, duplicados, factor, huecos) | Cualquier volumen | `7.5` · `7.1.5` · `8.5` |
| **N1** | **Activo (`v1.1`)** | Robust Z-Score (`MAD`) + Isolation Forest (`6%`) | ≥ `10` MAD / ≥ `30` IF | `8.5` · `9.1` |
| **N2** | Próximo | Holt-Winters / ETS (demanda `14`/`30` días) | ≥ `12–16` semanas | `ALM` · `LOG` |
| **N3** | Post-Excel | Random Forest / LightGBM + K-Means | ≥ `300–500` eventos | `MNT` · `OPE` · `DIR` |

**Fórmula `comb_ml_n1 v1.1` (`analytics/app/ml_combustible.py`):**

$$z_i = \frac{0.6745 \cdot (x_i - \text{mediana}(x))}{\text{MAD}(x)}, \qquad \text{delta\_acum}_t = s_0 + \sum_{i=1}^{t}(\text{ing}_i - \text{sal}_i)$$

![Evolución de alertas ML Run #1 a Run #5](docs/images/02_evolucion_alertas_ml_runs.png)

| Run | Acción aplicada | Filas | Basura ETL | Dup. | Diff `3.78` | Saltos | Fechas | Alertas |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **#1** | `v1.0` base (`saldo=0`) | `247` | *(en dup.)* | `41` | `83` | `6` | *(en saltos)* | **`165`** |
| **#2** | `v1.1` sep. ETL (`saldo=121.923`) | `247` | `35` | `6` | `83` | `0` | `3` | **`120`** |
| **#3** | Limpieza `38` filas basura (`bak_*`) | `209` | `0` | `0` | `83` | `0` | `3` | **`115`** |
| **#4** | Fix fechas cuadres `2,4,7` | `209` | `0` | `0` | `83` | `0` | `0` | **`112`** |
| **#5** | Factor exacto `3.785411784` | `209` | **`0`** | **`0`** | **`0`** | **`0`** | **`0`** | **`29`** |

*(Las `541` filas de `ml_predictions` = `165 + 120 + 115 + 112 + 29`. Una alerta indica revisión humana, no fraude.)*

---

## 8. Auditoría Forense de Combustible (6 Libros Excel)

![Panel Ejecutivo del Piloto Forense de Combustible](docs/images/04_hallazgos_combustible_readme.png)

* **H-01 (`7.5.3`, Alta):** encabezados cruzados (`GO-FORM-001` dice `GO-FOR-002`; `004`/`005` dicen `GO-FOR-003`).
* **H-02 (`8.5`, Crítica):** `GO-FOR-004` suma `25,257.605 gal` entradas vs. `26,633.807 gal` salidas (`1,399.341 gal` ocultos, `53` saldos negativos; est. `$15.6M–$16.5M COP` con tarifas `$11,140–$11,760/gal` del libro).
* **H-03 (`7.5`/`8.5`, Alta):** talonarios sin entrega `#163` (`8101–8150`) y `#166` (`8251–8300`); `16` recibos duplicados en hojas consecutivas; fecha año `1900`.
* **H-04 (`7.1.5`, Media):** factor `3.78` (`+0.143%`, `+20.030 gal` sobre `52,961 lt` en `GO-FOR-005`). **Ya corregido en SIGA.**
* **H-05 (`7.5`/`9.1`, Media):** pies de mes errados y pestañas mezcladas (`OCTUBRE 2026` incluye sep–nov).
* **H-06 (`GCF`, Media):** Cta. `729535` suma `$539,757,241 COP` (`1,453` reg. / `1,435` vacías, sin `Ref. #`).
* **H-07 (`ML`, Media):** `GO-FOR-003` (`496` tanqueos): `23` alertas, `9` extremos (`SXJ 914`: `373.75 km/gal`) y `7/9` bajo estándar.
* **H-08 (`DIR`, Baja):** `PRIMAX` placa `GESTRIESG` (`902.132 gal`, `$10,609,039 COP`, neg. `−31.082 gal`).

---

## 9. Procesadores de IA Auditable y Privacidad (Ley 1581/2012)

* **Privacidad (`analytics/app/privacy.py`):** seudonimización reversible en memoria antes de cualquier llamada LLM externa (`PERS_01`, `MAIL_01`, `ID_01`).
* **Adaptador agnóstico (`analytics/app/adapter.py`):** `LLM_PROVIDER=none` activo hoy (determinístico local en `7.6 GiB RAM`), listo para `gemini`, `openai` u `ollama`.
* **3 procesadores (`analytics/app/ai_processors.py`):**
  * **`CAUSA_RAIZ_10_2`:** 5 Porqués, Ishikawa y acciones correctivas para `NC-2026-001/002/003`.
  * **`NARRATIVA_COMB_9_1`:** resumen ejecutivo y decisiones incrustadas en el PDF.
  * **`PREAUDITOR_ISO_9_2`:** docs `VIGENTE` sin `ruta_evidencia`, NCs abiertas, clima y `hechos/72` pasos (`completada`).

```mermaid
stateDiagram-v2
    [*] --> BORRADOR: POST /api/analytics/ai/* (SHA-256)
    BORRADOR --> APROBADO: PATCH estado_revision (revisado_por)
    BORRADOR --> DESCARTADO: PATCH estado_revision (revisado_por)
```

---

## 10. Exportaciones Controladas (.xlsx / .pdf) y Endpoints Analíticos

* **Excel (`REP-OPE-COMB-R*.xlsx`):** hojas `00_CONTROL_DOCUMENTAL`, `01_ALERTAS_ML`, `02_MOVIMIENTOS`, `03_DESPACHOS` (autofiltro + `freeze_panes` + SHA-256 en `export_log`).
* **PDF (`REP-OPE-COMB-R*.pdf`):** 6 KPIs, gráfico doble `matplotlib`, Top 25 alertas y sección **Análisis Ejecutivo IA**.
* **Rol mínimo privilegio (`areconsa_analytics`):** `SELECT` op. (`REVOKE SELECT ON usuarios`) y R/W solo en las 6 tablas analíticas.
* **Endpoints (`/api/analytics/*` JWT Admin → `127.0.0.1:8090/api/v1/*`):** `GET /health`, `GET /combustible/latest`, `POST /combustible/run`, `GET /combustible/export/{xlsx|pdf}`, `POST /ai/preaudit`, `POST /ai/nc/:codigo`, `POST /ai/combustible/narrative`, `GET|PATCH /ai/runs`.

---

## 11. Roadmap de Ingeniería de Datos e IA

```mermaid
flowchart LR
    B[("Bronze (OLTP)<br/>PostgreSQL")] --> S["Silver<br/>Limpieza + gal/hora + Delta"]
    S --> G["Gold (KPIs)<br/>Costo por Obra y Eficiencia"]
    G --> AI1["N1 Activo: Anomalías (MAD + IF)"]
    G --> AI2["N2 Próximo: Pronóstico Bidón"]
    G --> AI3["N3 Post-Excel: Mant. Predictivo"]
```

* **Próximos hitos:** cerrar `IMP-01` (vincular `ruta_evidencia` en los `6` docs `VIGENTE`), avanzar `IMP-02` (matrices `4.1` DOFA/PESTEL con clima y `4.2` Partes Interesadas), migrar los Excel restantes hacia `staging_excel_*` (flota/horómetros, mantenimiento, almacén, compras, comercial y GH), activar LLM externo anonimizado si se requiere y evaluar restricción `UNIQUE` sobre recibos válidos.

---

## Documentación Detallada (`docs/`)

Para mantener este `README.md` claro frente a los **25 módulos** del menú lateral (**6** de Gestión Documental ISO 9001 + **19** Operativos), las **70 tablas** en PostgreSQL y los **18 hitos / 72 pasos** ISO 9001:2026:

* **[Módulos, Pantallas y API (`docs/MODULOS_Y_API.md`)](docs/MODULOS_Y_API.md)** — Los 25 módulos laterales, 22 endpoints inline, 8 routers montados, 17 rutas auxiliares, middlewares y utilidades.
* **[Plan ISO 9001:2026 (`docs/PLAN_ISO_9001_2026.md`)](docs/PLAN_ISO_9001_2026.md)** — Los 18 hitos (`IMP-01`…`IMP-18`), semanas `S1–S28`, cláusulas, entregables y fases `F1–F6`.
* **[ML e IA Auditable (`docs/ML_E_IA.md`)](docs/ML_E_IA.md)** — Compuertas N0–N3, matemáticas `comb_ml_n1 v1.1`, `privacy.py` (Ley 1581), adaptador LLM, HITL y exportes `.xlsx`/`.pdf`.
* **[Auditoría Forense de Combustible (`docs/AUDITORIA_FORENSE_COMBUSTIBLE.md`)](docs/AUDITORIA_FORENSE_COMBUSTIBLE.md)** — Runs `#1`–`#5`, hallazgos `H-01`–`H-08`, respaldos `bak_*` y NCs abiertas.
* **[Operación y Seguridad (`docs/OPERACION_Y_SEGURIDAD.md`)](docs/OPERACION_Y_SEGURIDAD.md)** — Topología PM2/Cloudflare, permisos PostgreSQL y auditoría/política de scripts `.sh`.

---

## 12. Autoría

**Alexander Mosquera Fajardo** (`@alexelgordo72`)  
*Ingeniería de Datos e IA · Desarrollo de Software · Consultoría en Sistemas de Información*
