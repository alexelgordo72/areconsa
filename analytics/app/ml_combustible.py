import json
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sqlalchemy import text
from .config import settings
from .db import engine

BAD_REC = {"RECIBO #", "RECIBO#", "RECIBO", "#", ""}
BAD_EQ = {"EQUIPO", "MAQUINA", ""}

def _rz(s: pd.Series) -> pd.Series:
    med = s.median()
    mad = float(np.median(np.abs(s - med)))
    return pd.Series(0.0, index=s.index) if mad == 0 else 0.6745 * (s - med) / mad

def run_combustible_ml(user: str = "system", saldo_inicial: float = 0.0) -> dict:
    lpg = settings.liters_per_gallon
    alerts, metrics = [], {}
    with engine.begin() as conn:
        mov = pd.read_sql(text("SELECT id,fecha,placa_registrada,galones_ingreso,galones_salida FROM combustible_bidon_movimientos ORDER BY fecha,id"), conn)
        des = pd.read_sql(text("SELECT id,cuadre_id,fecha,equipo_nombre,recibo_numero,litros,galones FROM combustible_bidon_despachos ORDER BY fecha,id"), conn)
        cua = pd.read_sql(text("SELECT id,fecha,dato_inicial,dato_final,total_litros,total_galones FROM combustible_bidon_cuadres ORDER BY dato_inicial,id"), conn)
        tal = pd.read_sql(text("SELECT id,numero_talonario,consecutivo_inicial,consecutivo_final FROM combustible_talonarios ORDER BY consecutivo_inicial"), conn)
        if len(mov):
            mov["ing"] = pd.to_numeric(mov["galones_ingreso"], errors="coerce").fillna(0.0)
            mov["sal"] = pd.to_numeric(mov["galones_salida"], errors="coerce").fillna(0.0)
            mov["delta_acum"] = saldo_inicial + (mov["ing"] - mov["sal"]).cumsum()
            sal = mov[mov["sal"] > 0].copy()
            if len(sal) >= 10:
                sal["rz"] = _rz(sal["sal"])
                if_flag = pd.Series(False, index=sal.index)
                if len(sal) >= 30:
                    iso = IsolationForest(contamination=0.06, random_state=42)
                    if_flag = pd.Series(iso.fit_predict(sal[["sal", "ing"]]) == -1, index=sal.index)
                for i, r in sal.iterrows():
                    reasons = []
                    if abs(r["rz"]) > 2.5: reasons.append(f"z_robusto={r['rz']:.2f}")
                    if if_flag.loc[i]: reasons.append("isolation_forest")
                    if r["delta_acum"] < 0: reasons.append(f"delta_acum={r['delta_acum']:.2f}")
                    if reasons:
                        stat_hi = abs(r["rz"]) > 2.5 or if_flag.loc[i]
                        lvl = "CRITICO" if abs(r["rz"]) > 3.5 or (stat_hi and r["delta_acum"] < 0) else "ATIPICO"
                        sc = max(25.0, min(100.0, round(abs(r["rz"]) * 20, 2))) if stat_hi else min(45.0, round(abs(r["delta_acum"]) / 4, 2))
                        alerts.append(("movimiento", str(r["id"]), sc, lvl, reasons))
            metrics["movimientos_total"] = int(len(mov))
            metrics["movimientos_salidas"] = int(len(sal))
            metrics["saldo_inicial_usado"] = float(saldo_inicial)
            metrics["saldos_negativos"] = int((mov["delta_acum"] < 0).sum())
        if len(des):
            rec_s = des["recibo_numero"].astype(str).str.strip().str.upper()
            eq_s = des["equipo_nombre"].astype(str).str.strip().str.upper()
            is_hdr = rec_s.isin(BAD_REC) & eq_s.isin(BAD_EQ)
            n_hdr = int(is_hdr.sum())
            if n_hdr:
                alerts.append(("despacho_etl", "headers", 90.0, "CRITICO", [f"filas_encabezado_importadas={n_hdr}"]))
            clean = des[~is_hdr].copy()
            clean["lt"] = pd.to_numeric(clean["litros"], errors="coerce").fillna(0.0)
            clean["gl"] = pd.to_numeric(clean["galones"], errors="coerce").fillna(0.0)
            clean["drift"] = (clean["lt"] / lpg - clean["gl"]).abs()
            dup = clean["recibo_numero"].astype(str).str.strip().duplicated(keep=False)
            for i, r in clean.iterrows():
                rs = []
                if dup.loc[i]: rs.append(f"recibo_duplicado={r['recibo_numero']}")
                if r["drift"] > 0.02: rs.append(f"diff_conv={r['drift']:.3f}gal")
                if rs:
                    alerts.append(("despacho", str(r["id"]), 85.0 if dup.loc[i] else 50.0, "CRITICO" if dup.loc[i] else "ATIPICO", rs))
            metrics["despachos_total"] = int(len(des))
            metrics["despachos_basura_header"] = n_hdr
            metrics["despachos_limpios"] = int(len(clean))
            metrics["recibos_duplicados"] = int(dup.sum())
            metrics["despachos_diff_conv"] = int((clean["drift"] > 0.02).sum())
        saltos_med, fechas_desord = 0, 0
        if len(cua) > 1:
            di = pd.to_numeric(cua["dato_inicial"], errors="coerce")
            df = pd.to_numeric(cua["dato_final"], errors="coerce")
            fdt = pd.to_datetime(cua["fecha"], errors="coerce")
            for k in range(1, len(cua)):
                if abs(di.iloc[k] - df.iloc[k - 1]) > 0.5:
                    saltos_med += 1
                    alerts.append(("cuadre", str(cua["id"].iloc[k]), 75.0, "CRITICO", [f"salto_medidor={di.iloc[k]-df.iloc[k-1]:.2f}lt"]))
                if fdt.iloc[k] < fdt.iloc[k - 1]:
                    fechas_desord += 1
                    alerts.append(("cuadre_fecha", str(cua["id"].iloc[k]), 70.0, "ATIPICO", [f"fecha_menor_a_previa={str(fdt.iloc[k])[:10]}<{str(fdt.iloc[k-1])[:10]}"]))
        metrics["cuadres_saltos"] = saltos_med
        metrics["cuadres_fechas_desord"] = fechas_desord
        gaps = []
        if len(tal):
            nums = set()
            for _, r in tal.iterrows():
                nums.update(range(int(r["consecutivo_inicial"]), int(r["consecutivo_final"]) + 1))
            mn, mx = int(tal["consecutivo_inicial"].min()), int(tal["consecutivo_final"].max())
            miss = sorted(set(range(mn, mx + 1)) - nums)
            if miss:
                s = p = miss[0]
                for x in miss[1:]:
                    if x == p + 1: p = x
                    else: gaps.append(f"{s}-{p}"); s = p = x
                gaps.append(f"{s}-{p}")
                alerts.append(("talonario", "gaps", 75.0, "ATIPICO", [f"huecos={','.join(gaps)}"]))
        metrics["talonarios_huecos"] = gaps
        metrics["alertas_total"] = len(alerts)
        run_id = conn.execute(text(
            "INSERT INTO ml_model_runs (modelo,version,entidad,filas_usadas,metricas,estado,ejecutado_por) "
            "VALUES ('comb_ml_n1','1.1','combustible',:n,CAST(:m AS jsonb),'OK',:u) RETURNING id"
        ), {"n": int(len(mov) + len(des) + len(cua)), "m": json.dumps(metrics), "u": user}).scalar_one()
        for ent, eid, sc, lvl, rs in alerts:
            conn.execute(text(
                "INSERT INTO ml_predictions (run_id,entidad,entidad_id,score,nivel,razones) "
                "VALUES (:rid,:e,:eid,:s,:l,CAST(:rs AS jsonb))"
            ), {"rid": run_id, "e": ent, "eid": eid, "s": sc, "l": lvl, "rs": json.dumps(rs)})
    return {"run_id": run_id, "metricas": metrics, "alertas_muestra": alerts[:10]}
