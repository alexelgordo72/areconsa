# Motor de Machine Learning (N0–N3), IA Auditable y Exportaciones 7.5

Microservicio privado `areconsa-analytics` (PM2 #3, Python `3.12.3` / FastAPI en `127.0.0.1:8090`, `534` LOC en `analytics/app/`). Accesible solo mediante el proxy JWT de Express (`/api/analytics/*`) con `X-Internal-Token` y `X-User`.

![Pipelines ML e IA](images/03_pipeline_ml_e_ia.png)

## 1. Compuertas de madurez ML (`min_rows`)

| Nivel | Estado | Método | Compuerta mínima | Cláusula |
| :---: | :---: | :--- | :--- | :--- |
| **N0** | Activo | Forense determinístico (ETL, duplicados, factor, huecos) | Cualquier volumen | `7.5` / `7.1.5` / `8.5` |
| **N1** | Activo (`comb_ml_n1 v1.1`) | Robust Z-Score (MAD) + Isolation Forest (`6%`) | >= 10 MAD / >= 30 IF | `8.5` / `9.1` |
| **N2** | Próximo | Promedio móvil ponderado / Holt-Winters (ETS) | >= 12–16 semanas | `ALM` / `LOG` |
| **N3** | Post-Excel | Random Forest / LightGBM + K-Means | >= 300–500 eventos | `MNT` / `OPE` / `DIR` |

## 2. Lógica matemática de `comb_ml_n1 v1.1`

$$z_i = \frac{0.6745 \cdot (x_i - \text{mediana}(x))}{\text{MAD}(x)}, \qquad \text{delta\_acum}_t = s_0 + \sum_{i=1}^{t}(\text{ing}_i - \text{sal}_i)$$

* **Movimientos:** `CRITICO` si `|z| > 3.5` o (`|z| > 2.5` / IF con `delta_acum < 0`); `ATIPICO` si solo hay saldo negativo. Una alerta exige revisión humana (no equivale a fraude).
* **Despachos:** separa basura de encabezado ETL (`RECIBO #` / `EQUIPO`), detecta duplicados y verifica exactitud metrológica `|lt/3.785411784 - gal| > 0.02`.
* **Cuadres y talonarios:** ordena por `dato_inicial` para separar saltos físicos del medidor de fechas invertidas; reporta huecos de consecutivos.

## 3. Procesadores de IA y Privacidad (Ley 1581/2012)

* **`privacy.py`:** seudonimización reversible en memoria (`PERS_01`, `MAIL_01`, `ID_01`) antes de invocar cualquier LLM externo.
* **`adapter.py`:** agnóstico (`LLM_PROVIDER=none` activo hoy en `7.6 GiB RAM`; soporta `gemini`, `openai` u `ollama` vía `.env`).
* **`ai_processors.py`:**
  * `CAUSA_RAIZ_10_2`: 5 Porqués, Ishikawa y acciones correctivas sobre una NC (`10.2`).
  * `NARRATIVA_COMB_9_1`: resumen ejecutivo y decisiones incrustadas en el PDF (`9.1`/`9.3`).
  * `PREAUDITOR_ISO_9_2`: docs `VIGENTE` sin `ruta_evidencia`, NCs abiertas, clima y `hechos/72` pasos (`9.2`).

```mermaid
stateDiagram-v2
    [*] --> BORRADOR: POST /api/analytics/ai/* (SHA-256)
    BORRADOR --> APROBADO: PATCH estado_revision (revisado_por)
    BORRADOR --> DESCARTADO: PATCH estado_revision (revisado_por)
```

## 4. Exportaciones controladas (`exporters.py`) y endpoints

* **Excel (`REP-OPE-COMB-R*.xlsx`):** `00_CONTROL_DOCUMENTAL`, `01_ALERTAS_ML`, `02_MOVIMIENTOS`, `03_DESPACHOS` (SHA-256 en `export_log`).
* **PDF (`REP-OPE-COMB-R*.pdf`):** 6 KPIs, gráfico doble `matplotlib`, Top 25 alertas y bloque **Análisis Ejecutivo IA**.
* **Endpoints `/api/analytics/*` (JWT Admin):** `GET /health`, `GET /combustible/latest`, `POST /combustible/run`, `GET /combustible/export/{xlsx|pdf}`, `POST /ai/preaudit`, `POST /ai/nc/:codigo`, `POST /ai/combustible/narrative`, `GET|PATCH /ai/runs`.
