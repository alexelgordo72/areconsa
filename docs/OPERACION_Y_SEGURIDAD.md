# Operación, Seguridad PostgreSQL y Política de Scripts `.sh`

## 1. Infraestructura y PM2 (`Are-Server-Lubuntu`)

* **Hardware:** 4 vCPU · 7.6 GiB RAM · Python `3.12.3` · Node.js `v22.22.2`.
* **Flujo de red:** Cloudflare Edge → Cloudflare Tunnel → Reverse Proxy → `areconsa-frontend` (PM2 #1, `:8081`), `areconsa-backend-dev` (PM2 #2, `:8083`) y `areconsa-analytics` (PM2 #3, solo `127.0.0.1:8090`).
* **Cron semanal:** `backend/alertas_lunes.js` (`0 8 * * 1`, `America/Bogota`). Destinatarios cargados únicamente desde `backend/.env` (`ALERTAS_WHATSAPP_DESTINATARIOS`, `ALERTAS_CUMPLE_DESTINATARIOS`).

## 2. Seguridad en PostgreSQL (`areconsadb_dev`)

* **Rol `areconsa_analytics` (mínimo privilegio):** `SELECT` sobre tablas operativas (`REVOKE SELECT ON usuarios`), `INSERT`/`UPDATE` solo en las 6 tablas analíticas e `INSERT` en `iso_audit_log`.
* **Triggers automáticos:** `fn_iso_audit_trigger()` en `staging_excel_lotes`, `ml_model_runs`, `ia_analysis_runs`, `export_log` e `iso_plan_tareas` (`iso_audit_log`: 120 eventos).

## 3. Auditoría e higiene de scripts `.sh` en Git

Escaneo inicial sobre **9 archivos `.sh` versionados** (y `backend/node_modules/bcrypt/test-docker.sh` solo en commits históricos):

| Archivo | Líneas | Hallazgos de patrón (pendiente inspección enmascarada) |
| :--- | :---: | :--- |
| `test_completo.sh` | 52 | `cred`, `pii` (prioridad alta) |
| `backup_semanal.sh` | 91 | `cred`, `pii`, `peligro` (prioridad alta) |
| `backup_diario.sh` | 43 | `cred` (prioridad alta) |
| `start.sh` | 23 | `infra`, `pii` |
| `diagnostico.sh` / `verificar.sh` / `verificar_final.sh` | 33 | `infra` (baja) |
| `start-caddy.sh` / `verificar_backups.sh` | 2 / 45 | Sin alertas |

### Reglas permanentes para scripts `.sh`

1. **Nunca** escribir contraseñas, tokens, claves API ni cadenas `postgresql://` en `.sh`; leer siempre desde `.env` (`set -a; source .env; set +a`) o `~/.pgpass` (`chmod 600`).
2. **Nunca** dejar teléfonos, correos ni cédulas en scripts de prueba/backup (Ley 1581/2012).
3. Antes de `rm -rf`, validar variables no vacías (`: "${VAR:?}"`) y nunca ejecutar comandos destructivos sin confirmación o ruta controlada.
4. Si un secreto real estuvo alguna vez en un commit, **rotarlo de inmediato** y evaluar limpieza de historial si el repositorio es público o compartido.
