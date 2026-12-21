# Auditoría Forense de Combustible — 6 Libros Excel y Runs ML #1–#5

![Evolución de alertas](images/02_evolucion_alertas_ml_runs.png)

## 1. Evolución `comb_ml_n1` en `areconsadb_dev`

| Run | Acción aplicada | Filas | Basura ETL | Dup. | Diff `3.78` | Saltos | Fechas | Alertas |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **#1** | `v1.0` base (`saldo=0`) | 247 | *(en dup.)* | 41 | 83 | 6 | *(en saltos)* | **165** |
| **#2** | `v1.1` sep. ETL (`saldo=121.923`) | 247 | 35 | 6 | 83 | 0 | 3 | **120** |
| **#3** | Limpieza reversible `38` filas (`bak_*`) | 209 | 0 | 0 | 83 | 0 | 3 | **115** |
| **#4** | Fix fechas cuadres `2, 4, 7` + `7` desp. | 209 | 0 | 0 | 83 | 0 | 0 | **112** |
| **#5** | Factor exacto `3.785411784` en código y BD | 209 | **0** | **0** | **0** | **0** | **0** | **29** |

Total en `ml_predictions`: **541 filas** (`165 + 120 + 115 + 112 + 29`). En Run #5 quedan `28` alertas en movimientos de salida (picos: `mov 26`, `mov 14`, `mov 4`, `mov 35`) y `1` por huecos en talonarios (`8101–8150`, `8251–8300`).

## 2. Hallazgos verificados (`H-01` a `H-08`)

![Panel ejecutivo combustible](images/04_hallazgos_combustible_readme.png)

* **H-01 (`7.5.3`, Alta):** encabezados cruzados (`GO-FORM-001` dice `GO-FOR-002`; `004`/`005` dicen `GO-FOR-003`).
* **H-02 (`8.5`, Crítica):** `GO-FOR-004` suma `25,257.605 gal` entradas vs. `26,633.807 gal` salidas (`1,399.341 gal` ocultos, `53` saldos negativos; est. `$15.6M–$16.5M COP` con tarifas `$11,140–$11,760/gal` del libro).
* **H-03 (`7.5`/`8.5`, Alta):** talonarios sin acta `#163` (`8101–8150`) y `#166` (`8251–8300`); `16` recibos duplicados en hojas consecutivas; fecha año `1900`.
* **H-04 (`7.1.5`, Media):** factor `3.78` (`+0.143%`, `+20.030 gal` sobre `52,961 lt` en `GO-FOR-005`). **Corregido en SIGA.**
* **H-05 (`7.5`/`9.1`, Media):** pies de mes errados y pestañas mezcladas (`OCTUBRE 2026` incluye sep–nov).
* **H-06 (`GCF`, Media):** Cta. `729535` suma `$539,757,241 COP` (`1,453` reg. / `1,435` vacías, sin `Ref. #`).
* **H-07 (`ML`, Media):** `GO-FOR-003` (`496` tanqueos): `23` alertas, `9` extremos (`SXJ 914`: `373.75 km/gal`) y `7/9` bajo estándar.
* **H-08 (`DIR`, Baja):** `PRIMAX` placa `GESTRIESG` (`902.132 gal`, `$10,609,039 COP`, neg. `−31.082 gal`).

## 3. Respaldos reversibles (`179` filas) y NCs abiertas

* `bak_despachos_etl_20261221` (38) · `bak_cuadres_fechas_20261221` (3) · `bak_despachos_fechas_20261221` (7) · `bak_despachos_gal_20261221` (96) · `bak_cuadres_gal_20261221` (35).
* **NCs abiertas en `iso_no_conformidades`:** `NC-2026-001` (`8.5.1`, flota), `NC-2026-002` (`8.5`, bidón), `NC-2026-003` (`7.5.3`, control documental y factor `3.78`). Documento: `INF-FOR-COMB-2026-001`.
