import hashlib, json
from sqlalchemy import text
from .adapter import call_llm
from .db import engine
from .privacy import anonymize

PROMPT_VER = "1.0"
SYS_NC = "Asesor ISO 9001:2026 ARECONSA. SOLO JSON: cinco_porques (5 str), ishikawa (dict), acciones_correctivas (3 dicts: accion, responsable, indicador_eficacia). No inventes cifras."
SYS_NARR = "Analista ejecutivo ISO 9001:2026. SOLO JSON: resumen_ejecutivo (str), hallazgos_clave (lista), decisiones_sugeridas (3 str). Usa solo cifras del JSON."
SYS_PRE = "Auditor interno ISO 9001:2026. SOLO JSON: resumen (str), hallazgos_criticos (lista), preguntas_auditor (5 str), prioridad_inmediata (3 str)."

def _rehydrate(obj, inv: dict[str, str]):
    raw = json.dumps(obj, ensure_ascii=False)
    for tk, val in inv.items():
        raw = raw.replace(tk, val)
    return json.loads(raw)

def _parse_json(txt: str, fb: dict) -> dict:
    s = (txt or "").strip()
    if s.startswith("```"):
        s = s.strip("`").replace("json", "", 1).strip()
    try:
        d = json.loads(s)
        return d if isinstance(d, dict) else fb
    except Exception:
        return {**fb, "texto_raw": (txt or "")[:2000]}

def _save(tipo: str, prov: str, model: str, h_in: str, out: dict) -> int:
    with engine.begin() as c:
        return int(c.execute(text(
            "INSERT INTO ia_analysis_runs "
            "(tipo_analisis,prompt_version,proveedor,modelo,hash_entrada,salida,estado_revision) "
            "VALUES (:t,:pv,:p,:m,:h,CAST(:s AS jsonb),'BORRADOR') RETURNING id"
        ), {"t": tipo, "pv": PROMPT_VER, "p": prov, "m": model,
            "h": h_in, "s": json.dumps(out, ensure_ascii=False)}).scalar_one())

async def analyze_nc(codigo_nc: str) -> dict:
    with engine.connect() as c:
        nc = c.execute(text(
            "SELECT codigo_nc,origen,proceso_area,clausula_iso,referencia_entidad,"
            "descripcion,contencion_inmediata,responsable,fecha_deteccion,estado "
            "FROM iso_no_conformidades WHERE codigo_nc=:k"
        ), {"k": codigo_nc}).mappings().first()
        if not nc:
            raise ValueError(f"NC no encontrada: {codigo_nc}")
    p = {k: str(v) if v is not None else "" for k, v in dict(nc).items()}
    raw = json.dumps(p, ensure_ascii=False, sort_keys=True)
    h_in = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    anon, inv = anonymize(raw, [p.get("responsable", "")])
    fb = {
        "modo": "ESTRUCTURADO_LOCAL", "codigo_nc": codigo_nc, "clausula_iso": p["clausula_iso"],
        "cinco_porques": [
            f"1. Hallazgo: {p['descripcion']}",
            "2. Control preventivo insuficiente en captura o seguimiento.",
            "3. Dependencia de Excel manual o alertas reactivas sin bloqueo.",
            "4. Regla automatica pendiente de formalizar en SIGA.",
            "5. Requiere validacion del lider para confirmar causa raiz.",
        ],
        "acciones_correctivas": [{"accion": f"Cerrar brecha en {p['referencia_entidad']} y adjuntar evidencia.",
            "responsable": p["responsable"] or "Proceso", "indicador_eficacia": "0 recurrencias en 30 dias"}],
    }
    res = await call_llm(SYS_NC, anon)
    out = fb if res["provider"] == "none" else _rehydrate(_parse_json(res["text"], fb), inv)
    rid = _save("CAUSA_RAIZ_10_2", res["provider"], res["model"], h_in, out)
    return {"ia_run_id": rid, "proveedor": res["provider"], "estado_revision": "BORRADOR", "resultado": out}

async def narrate_combustible(run_id: int | None = None) -> dict:
    with engine.connect() as c:
        q = text("SELECT id,modelo,version,filas_usadas,metricas FROM ml_model_runs WHERE id=:r") if run_id else text(
            "SELECT id,modelo,version,filas_usadas,metricas FROM ml_model_runs WHERE modelo='comb_ml_n1' ORDER BY id DESC LIMIT 1")
        mr = c.execute(q, {"r": run_id} if run_id else {}).mappings().first()
        if not mr:
            raise ValueError("No hay corridas ml_model_runs")
        top = c.execute(text(
            "SELECT entidad,entidad_id,score,nivel,razones FROM ml_predictions "
            "WHERE run_id=:r ORDER BY score DESC, id ASC LIMIT 10"
        ), {"r": int(mr["id"])}).mappings().all()
    m = dict(mr["metricas"]) if mr["metricas"] else {}
    snap = {"run_id": int(mr["id"]), "metricas": m, "top_alertas": [dict(x) for x in top]}
    raw = json.dumps(snap, ensure_ascii=False, sort_keys=True, default=str)
    h_in = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    anon, inv = anonymize(raw)
    fb = {
        "modo": "ESTRUCTURADO_LOCAL", "run_id": int(mr["id"]),
        "resumen_ejecutivo": (
            f"Run #{mr['id']} ({mr['filas_usadas']} filas): {m.get('despachos_limpios',0)} despachos limpios, "
            f"{m.get('recibos_duplicados',0)} dup, {m.get('despachos_diff_conv',0)} diff_conv, "
            f"{m.get('cuadres_saltos',0)} saltos, {m.get('cuadres_fechas_desord',0)} fechas_desord, "
            f"{m.get('saldos_negativos',0)} saldos_neg y {m.get('alertas_total',0)} alertas."
        ),
        "hallazgos_clave": [f"Huecos talonarios: {m.get('talonarios_huecos', [])}"],
        "decisiones_sugeridas": [
            "Conciliar saldo inicial oficial de bidon y salidas atipicas.",
            "Documentar acta de talonarios faltantes (#163 y #166).",
            "Validar alertas criticas con Operaciones antes de cerrar NC-2026-002.",
        ],
    }
    res = await call_llm(SYS_NARR, anon)
    out = fb if res["provider"] == "none" else _rehydrate(_parse_json(res["text"], fb), inv)
    rid = _save("NARRATIVA_COMB_9_1", res["provider"], res["model"], h_in, out)
    return {"ia_run_id": rid, "proveedor": res["provider"], "estado_revision": "BORRADOR", "resultado": out}

async def run_preaudit() -> dict:
    with engine.connect() as c:
        docs = c.execute(text("SELECT codigo_doc,clausula_iso FROM iso_documentos_control WHERE estado='VIGENTE' AND (ruta_evidencia IS NULL OR TRIM(ruta_evidencia)='')")).mappings().all()
        ncs = c.execute(text("SELECT codigo_nc,clausula_iso,(COALESCE(TRIM(causa_raiz),'')='') AS sin_causa,(COALESCE(TRIM(accion_correctiva),'')='') AS sin_accion FROM iso_no_conformidades WHERE estado <> 'CERRADA'")).mappings().all()
        ro = c.execute(text("SELECT id,factor_climatico_contexto FROM iso_riesgos_oportunidades")).mappings().all()
        pr = c.execute(text("SELECT COUNT(*) AS tot, COALESCE(SUM(CASE WHEN completada THEN 1 ELSE 0 END),0) AS ok FROM iso_plan_tareas")).mappings().first()
        pt, ph = int(pr["tot"]), int(pr["ok"])
        ml = c.execute(text("SELECT metricas FROM ml_model_runs WHERE modelo='comb_ml_n1' ORDER BY id DESC LIMIT 1")).mappings().first()
    snap = {"docs_sin_ev": [dict(r) for r in docs], "ncs_abiertas": [dict(r) for r in ncs],
            "riesgos_total": len(ro), "riesgos_clima": sum(1 for r in ro if r["factor_climatico_contexto"]),
            "plan_pasos_total": int(pt), "plan_pasos_hechos": int(ph), "ultimo_ml": dict(ml["metricas"]) if ml and ml["metricas"] else {}}
    raw = json.dumps(snap, ensure_ascii=False, sort_keys=True, default=str)
    h_in = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    anon, inv = anonymize(raw)
    fb = {
        "modo": "ESTRUCTURADO_LOCAL",
        "resumen": f"{len(docs)} docs sin ruta_evidencia; {len(ncs)} NCs abiertas; {len(ro)} riesgos/op ({snap['riesgos_clima']} clima); {ph}/{pt} pasos plan completados.",
        "hallazgos_criticos": [
            f"7.5 sin evidencia: {', '.join(r['codigo_doc'] for r in docs) or 'Ninguno'}",
            f"10.2 sin causa/accion: {', '.join(r['codigo_nc'] for r in ncs if r['sin_causa'] or r['sin_accion']) or 'Ninguna'}",
        ],
        "prioridad_inmediata": [
            "Cargar ruta_evidencia y fecha_revision en docs VIGENTE.",
            "Documentar causa raiz y accion correctiva de NC-2026-001/002/003.",
            "Cerrar IMP-01 y avanzar matrices 4.1/4.2 (IMP-02).",
        ],
        "snapshot": snap,
    }
    res = await call_llm(SYS_PRE, anon)
    out = fb if res["provider"] == "none" else _rehydrate(_parse_json(res["text"], fb), inv)
    rid = _save("PREAUDITOR_ISO_9_2", res["provider"], res["model"], h_in, out)
    return {"ia_run_id": rid, "proveedor": res["provider"], "estado_revision": "BORRADOR", "resultado": out}
