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
