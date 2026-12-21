# ARECONSA System — Gestión Operativa, ISO y Control de Combustible

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-DB-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![PM2](https://img.shields.io/badge/PM2-Process-2B037A?style=flat-square&logo=pm2&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Tunnel-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![ISO](https://img.shields.io/badge/ISO-GO--PRD--001-0F172A?style=flat-square)

Plataforma web y API REST para **ARECONSA S.A.S.** enfocada en trazabilidad operativa y estandarización **ISO** (combustible bidón/tina y EDS, flota, empleados, cotizaciones y documentos).

Diseñada bajo arquitectura desacoplada **Frontend/API + PostgreSQL ACID + JWT**, preparada para analítica e **Inteligencia Artificial** (eficiencia gal/h, detección de anomalías y mantenimiento predictivo).

---

## 1. Arquitectura de Infraestructura

```mermaid
flowchart TB
    U["Usuario Web"] --> CF["Cloudflare Edge (HTTPS)"]
    CF --> TUN["Cloudflare Tunnel (cloudflared)"]
    TUN --> NGX["Reverse Proxy (80 / 443)"]
    NGX --> FE["areconsa-frontend (PM2 #1 · :8081)"]
    NGX --> BE["areconsa-backend-dev (PM2 #2 · :8083)"]
    FE -.->|"fetch + Bearer JWT"| BE
    BE --> PG[("PostgreSQL areconsadb_dev")]
    PG --> BK["Backups (.sql.gz + .tar.gz)"]
```

---

## 2. Módulos Funcionales

| Módulo | Estándar / Ruta | Capacidades Clave |
| :--- | :--- | :--- |
| **Combustible** | ISO GO-PRD-001 | Cuadre diario (GO-FOR-005), litros a galones (/ 3.78), EDS, Kardex (GO-FOR-004), solicitudes y Excel. |
| **Operarios** | /api/empleados | CRUD completo con cédula única, selectores dinámicos y modal rápido + Nuevo Operario. |
| **Flota** | Catálogos | Maquinaria amarilla y vehículos, horómetro inicial/final y novedades. |
| **Gestión ISO** | Dashboard | Cotizaciones, documentos de empleados y control operativo centralizado. |

---

## 3. Flujo Transaccional: Combustible y Operarios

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

    Op->>UI: Registra contador y despachos (L / 3.78)
    UI->>API: POST /api/combustible/cuadres
    API->>DB: Transacción ACID (Cuadre + Despachos + Bidón)
    DB-->>API: Commit OK
```

---

## 4. Modelo Entidad-Relación

El DDL completo sin datos sensibles está en [docs/schema.sql](docs/schema.sql).

```mermaid
erDiagram
    EMPLEADOS {
        int id PK
        varchar nombres
        varchar apellidos
        varchar cedula UK
        varchar cargo
        varchar email
        varchar telefono
    }
    USUARIOS {
        int id PK
        int empleado_id FK
        varchar username
        varchar rol
    }
    DOCUMENTOS_EMPLEADO {
        int id PK
        int empleado_id FK
        varchar tipo_documento
    }
    ACTIVIDAD_EQUIPOS {
        int id PK
        int operador_id FK
        date fecha
        numeric horometro_ini
        numeric horometro_fin
    }
    RECIBOS_OBRA {
        int id PK
        int operador_id FK
        date fecha
    }
    EMPLEADOS ||--o{ USUARIOS : "autentica"
    EMPLEADOS ||--o{ DOCUMENTOS_EMPLEADO : "posee"
    EMPLEADOS ||--o{ ACTIVIDAD_EQUIPOS : "opera"
    EMPLEADOS ||--o{ RECIBOS_OBRA : "firma"
```

---

## 5. Estructura y Endpoints Clave

```text
areconsa/
├── backend/
│   ├── middleware/auth.js      # authMiddleware (JWT)
│   ├── routes/empleados.js     # CRUD /api/empleados
│   ├── utils/database.js       # Pool PostgreSQL
│   └── server.js               # Express (:8083)
├── frontend/areconsa/
│   ├── dashboard.html          # Contenedor SPA principal
│   └── combustible.html        # ISO GO-PRD-001 + Modal Operario
├── docs/schema.sql             # DDL limpio (sin datos)
└── .gitignore                  # Excluye .env, backups y llaves
```

| Método | Endpoint | Función |
| :--- | :--- | :--- |
| GET | /api/empleados | Lista empleados con nombre_completo. |
| POST | /api/empleados | Registra empleado/operario (cedula única). |
| PUT / DELETE | /api/empleados/:id | Actualiza o elimina empleado. |
| GET | /api/combustible/catalogos | Equipos, maquinaria amarilla y centros de costo. |
| GET | /api/combustible/reporte/excel | Reporte mensual en Excel (?mes=YYYY-MM). |

### Operación PM2

```bash
sudo pm2 status
sudo pm2 restart 1 2
sudo pm2 logs 2 --lines 20 --nostream
```

---

## 6. Roadmap de Ingeniería de Datos e IA

```mermaid
flowchart LR
    B[("Bronze (OLTP)<br/>PostgreSQL")] --> S["Silver<br/>Limpieza + gal/hora + Delta Contador"]
    S --> G["Gold (KPIs)<br/>Costo por Obra y Eficiencia"]
    G --> AI1["Anomalías (Isolation Forest / Z-Score)"]
    G --> AI2["Pronóstico Reposición Bidón"]
    G --> AI3["Mantenimiento Predictivo (Horómetro)"]
```

* **Eficiencia por equipo:** galones despachados / (horómetro fin - horómetro inicio).
* **Control de merma:** alerta automática cuando |Total Contador - Suma Recibos| > 0.5 gal.

---

## Autoría

**Alexander Mosquera Fajardo** (@alexelgordo72)  
*Ingeniería de Datos e IA · Desarrollo de Software · Consultoría en Sistemas de Información*

---

## 4. Modulo Nativo: Auditoria ISO 9001:2026 en SIGA (feat/siga-iso9001)

Integracion nativa en `frontend/areconsa/siga.html` conectada a `https://api.areconsa.com.co/api/iso/` con JWT (`localStorage.token`).

### Estructura de archivos

```text
areconsa-system-dev/
├── README.md
├── backend/
│   ├── server.js · server_siga_dev.js
│   ├── routes/{documentos,extintores,gestionHumana,iso,permisosApp,sig}.js
│   └── utils/isoAuditContext.js
├── frontend/
│   ├── login.html · siga.html
│   └── areconsa/{siga.html,dashboard.html,login.html}
└── respaldos/
```

### Arquitectura del modulo ISO 9001:2026

```mermaid
flowchart TD
    subgraph UI["Portal SIGA (siga.html)"]
        NAV["switchModule('iso9001')"]
        SEC["#iso9001NativeSection"]
        TABS["Bitacora · 7.5 · 6.1 · 10.2"]
    end
    subgraph API["Backend (:8083)"]
        ISO["backend/routes/iso.js"]
        CTX["utils/isoAuditContext.js"]
    end
    DB[("PostgreSQL areconsadb_dev")]
    NAV --> SEC --> TABS
    TABS -->|"Bearer JWT"| ISO
    ISO --> CTX --> DB
```

### Cumplimiento frente a capitulos ISO 9001:2026

| Capitulo | Alcance en SIGA | Estado |
| :--- | :--- | :--- |
| 4. Contexto | Mapa de 8 procesos y caracterizacion | Operativo |
| 6.1 Riesgos | Pestana Riesgos (6.1) -> /api/iso/riesgos | Pendiente 404 |
| 7.5 Docs | TRD, Documentos SIG y pestana 7.5 | Operativo |
| 9.2 Auditoria | Bitacora filtrable (/api/iso/audit-log) | Operativo |
| 10.2 NC | Pestana No Conformidades (10.2) | Operativo |

---

## 7. Analítica, ML (N0–N3), IA Auditable y Auditoría Forense (feat/siga-iso9001)

Rama `feat/siga-iso9001` (commits `2663527`, `dc89584`, `6d8df47`). PostgreSQL/SIGA opera como única fuente de verdad y Excel/PDF como salidas controladas (`7.5`) con ML explicable e IA auditable con revisión humana.

| Componente | Estado verificado |
| :--- | :--- |
| Microservicio `areconsa-analytics` (PM2 #3) | Python `3.12.3` / FastAPI en `127.0.0.1:8090` |
| Backend `areconsa-backend-dev` (PM2 #2) | Node `v22.22.2` / Express (`:8083`) — proxy `/api/analytics/*` |
| BD `areconsadb_dev` | 59 tablas op./ISO + 6 analíticas + `bak_*_20261221` |
| Hardware (`Are-Server-Lubuntu`) | 4 vCPU · 7.6 GiB RAM (`LLM_PROVIDER=none` activo) |
| Factor conversión (`7.1.5`) | `3.785411784 lt/gal` (reemplaza `3.78`) |
| Alertas `comb_ml_n1` (Run #1 → #5) | **`165` → `29`** (`−136`, **`−82.4%`**) |

### 7.1 Arquitectura del Sistema

![Arquitectura SIGA + ISO 9001:2026 + ML/IA](docs/images/01_arquitectura_siga_iso_ml_ia.png)

El navegador nunca accede directo a FastAPI (`:8090`) ni a PostgreSQL. Express valida JWT y rol (`SUPERUSUARIO`/`ADMINISTRADOR`), envía `X-User` y firma con `X-Internal-Token`.

```mermaid
flowchart LR
  UI["siga.html / combustible.html"] -->|HTTPS + JWT| BE["Express :8083<br/>routes/analytics.js"]
  BE -->|X-Internal-Token + X-User| PY["FastAPI 127.0.0.1:8090<br/>ML · IA · Export"]
  BE -->|R/W| PG[("PostgreSQL<br/>areconsadb_dev")]
  PY -->|SELECT op. excl. usuarios<br/>R/W analítica| PG
  PY -.->|Opcional · Ley 1581| LLM["LLM externo"]
  PY --> OUT[".xlsx / .pdf + SHA-256"]
```

### 7.2 Proceso de Machine Learning (N0–N3)

![Pipelines ML e IA Auditable](docs/images/03_pipeline_ml_e_ia.png)

| Nivel | Estado | Método | Compuerta mínima | Cláusula |
| :---: | :---: | :--- | :--- | :--- |
| **N0** | Activo | Forense determinístico (ETL, duplicados, factor, huecos) | Cualquier volumen | `7.5` · `7.1.5` · `8.5` |
| **N1** | Activo (`v1.1`) | Robust Z-Score (MAD) + Isolation Forest (`6%`) | ≥ 10 MAD / ≥ 30 IF | `8.5` · `9.1` |
| **N2** | Próximo | Holt-Winters / ETS (demanda 14/30 días) | ≥ 12–16 semanas | `ALM` · `LOG` |
| **N3** | Post-Excel | Random Forest / LightGBM + K-Means | ≥ 300–500 eventos | `MNT` · `OPE` · `DIR` |

**Fórmula `comb_ml_n1 v1.1` (`analytics/app/ml_combustible.py`):**

$$z_i = \frac{0.6745 \cdot (x_i - \text{mediana}(x))}{\text{MAD}(x)}, \quad \text{delta\_acum}_t = s_0 + \sum_{i=1}^{t}(\text{ing}_i - \text{sal}_i)$$

Alerta `CRITICO` si `|z| > 3.5` o (`|z| > 2.5`/IF con `delta_acum < 0`); `ATIPICO` si solo hay saldo negativo. Una alerta requiere revisión humana (no equivale a fraude).

### 7.3 Evolución del Piloto ML (Runs #1 → #5) y Hallazgos Forenses

![Evolución alertas ML Run #1 a #5](docs/images/02_evolucion_alertas_ml_runs.png)

| Run | Acción aplicada | Filas | Basura ETL | Dup. | Diff `3.78` | Saltos | Fechas | Alertas |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **#1** | `v1.0` base (`saldo=0`) | 247 | *(en dup.)* | 41 | 83 | 6 | *(en saltos)* | **165** |
| **#2** | `v1.1` sep. ETL (`saldo=121.923`) | 247 | 35 | 6 | 83 | 0 | 3 | **120** |
| **#3** | Limpieza `38` filas basura (`bak_*`) | 209 | 0 | 0 | 83 | 0 | 3 | **115** |
| **#4** | Fix fechas cuadres `2,4,7` | 209 | 0 | 0 | 83 | 0 | 0 | **112** |
| **#5** | Factor exacto `3.785411784` | 209 | **0** | **0** | **0** | **0** | **0** | **29** |

**Panel ejecutivo (6 libros Excel, Dic 2025 – Nov 2026):**

![Panel ejecutivo combustible](docs/images/04_hallazgos_combustible_readme.png)

### 7.4 Hallazgos Forenses Verificados (H-01 a H-08)

* **H-01 (`7.5.3`):** encabezados cruzados (`GO-FORM-001` dice `GO-FOR-002`; `004`/`005` dicen `GO-FOR-003`).
* **H-02 Crítica (`8.5`):** `GO-FOR-004` suma `25,257.605 gal` entradas vs. `26,633.807 gal` salidas (`1,399.341 gal` ocultos, `53` saldos negativos, est. `$15.6M–$16.5M COP` con tarifas `$11,140–$11,760/gal` del mismo libro).
* **H-03 (`7.5`/`8.5`):** talonarios sin entrega `#163` (`8101–8150`) y `#166` (`8251–8300`); `16` recibos duplicados en hojas consecutivas; fecha año `1900`.
* **H-04 (`7.1.5`):** factor `3.78` (`+0.143%`, `+20.030 gal` sobre `52,961 lt` en `GO-FOR-005`). **Corregido en SIGA.**
* **H-05 (`7.5`/`9.1`):** pies de mes errados y pestañas mezcladas (`OCTUBRE 2026` incluye sep–nov).
* **H-06 (`GCF`):** Cta. `729535` suma `$539,757,241 COP` (`1,453` reg. / `1,435` vacías, sin `Ref. #`).
* **H-07 (`ML`):** `GO-FOR-003` (`496` tanqueos): `23` alertas, `9` extremos (`SXJ 914`: `373.75 km/gal`) y 7/9 bajo estándar.
* **H-08 (`DIR`):** `PRIMAX` placa `GESTRIESG` (`902.132 gal`, `$10,609,039 COP`, neg. `−31.082 gal`).

### 7.5 Procesadores de IA Auditable (Ley 1581/2012 + HITL)

* **Privacidad (`privacy.py`):** antes de llamar a un LLM externo, sustituye nombres (`PERS_01`), correos (`MAIL_01`) y documentos/NIT (`ID_01`); rehidrata solo dentro de SIGA.
* **Adaptador agnóstico (`adapter.py`):** `LLM_PROVIDER=none` activo hoy (determinístico local por `7.6 GiB RAM`); listo para `gemini`, `openai` u `ollama`.
* **Procesadores (`ai_processors.py`):**
  * `CAUSA_RAIZ_10_2`: 5 Porqués, Ishikawa y acciones para `NC-2026-001/002/003`.
  * `NARRATIVA_COMB_9_1`: resumen ejecutivo y decisiones incrustadas en el PDF.
  * `PREAUDITOR_ISO_9_2`: docs `VIGENTE` sin evidencia, NCs abiertas, clima y `hechos/72` pasos.

```mermaid
stateDiagram-v2
  [*] --> BORRADOR: POST /api/analytics/ai/* (SHA-256)
  BORRADOR --> APROBADO: PATCH estado_revision (revisado_por)
  BORRADOR --> DESCARTADO: PATCH estado_revision (revisado_por)
```

### 7.6 Exportaciones Controladas (7.5), BD Analítica y Endpoints

* **Excel (`REP-OPE-COMB-R*.xlsx`):** hojas `00_CONTROL_DOCUMENTAL`, `01_ALERTAS_ML`, `02_MOVIMIENTOS`, `03_DESPACHOS` (autofiltro + `freeze_panes` + SHA-256 en `export_log`).
* **PDF (`REP-OPE-COMB-R*.pdf`):** 6 KPIs, gráfico doble `matplotlib`, Top 25 alertas y bloque **Análisis Ejecutivo IA**.
* **Tablas analíticas (triggers `fn_iso_audit_trigger()`):** `staging_excel_lotes`, `staging_excel_filas`, `ml_model_runs`, `ml_predictions`, `ia_analysis_runs`, `export_log`.
* **Rol mínimo privilegio (`areconsa_analytics`):** `SELECT` operativo (excl. `usuarios`) y R/W solo en tablas analíticas.
* **Endpoints (`/api/analytics/*` JWT Admin → `127.0.0.1:8090/api/v1/*`):** `GET /health`, `GET /combustible/latest`, `POST /combustible/run`, `GET /combustible/export/{xlsx|pdf}`, `POST /ai/preaudit`, `POST /ai/nc/:codigo`, `POST /ai/combustible/narrative`, `GET|PATCH /ai/runs`.
* **NCs abiertas:** `NC-2026-001` (flota), `NC-2026-002` (bidón), `NC-2026-003` (`7.5.3`). Doc: `INF-FOR-COMB-2026-001`.
