import hashlib, io, json
from datetime import datetime
from xml.sax.saxutils import escape
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from openpyxl.styles import Alignment, Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import text
from .config import settings
from .db import engine

def _load_data(run_id: int | None):
    with engine.connect() as c:
        q = text("SELECT * FROM ml_model_runs WHERE id=:r") if run_id else text(
            "SELECT * FROM ml_model_runs WHERE modelo='comb_ml_n1' ORDER BY id DESC LIMIT 1")
        mr = c.execute(q, {"r": run_id} if run_id else {}).mappings().first()
        if not mr:
            raise ValueError("No hay corridas ml_model_runs")
        rid = int(mr["id"])
        preds = pd.read_sql(text("SELECT entidad,entidad_id,score,nivel,razones,revisada FROM ml_predictions WHERE run_id=:r ORDER BY score DESC,id ASC"), c, params={"r": rid})
        mov = pd.read_sql(text("SELECT id,fecha,placa_registrada,galones_ingreso,galones_salida FROM combustible_bidon_movimientos ORDER BY fecha,id"), c)
        des = pd.read_sql(text("SELECT id,cuadre_id,fecha,equipo_nombre,recibo_numero,litros,galones FROM combustible_bidon_despachos ORDER BY fecha,id"), c)
    preds["razones_txt"] = preds["razones"].apply(lambda v: "; ".join(map(str, v)) if isinstance(v, list) else str(v or ""))
    return dict(mr), rid, preds, mov, des

def _log_export(user: str, fmt: str, code: str, flt: dict, data: bytes) -> str:
    sha = hashlib.sha256(data).hexdigest()
    with engine.begin() as c:
        c.execute(text("INSERT INTO export_log (usuario,formato,reporte_codigo,filtros,sha256) VALUES (:u,:f,:c,CAST(:fl AS jsonb),:s)"),
                  {"u": user, "f": fmt, "c": code, "fl": json.dumps(flt), "s": sha})
    return sha

def build_combustible_xlsx(run_id: int | None = None, user: str = "system"):
    mr, rid, preds, mov, des = _load_data(run_id)
    code = f"REP-OPE-COMB-R{rid}"
    met = mr["metricas"] if isinstance(mr["metricas"], dict) else {}
    ctrl = pd.DataFrame([
        ["Codigo", code], ["Run ML", rid], ["Generado", datetime.now().strftime("%Y-%m-%d %H:%M")],
        ["Usuario", user], ["Factor lt/gal", settings.liters_per_gallon],
        ["Movimientos", met.get("movimientos_total", 0)], ["Despachos", met.get("despachos_total", 0)],
        ["Alertas", met.get("alertas_total", 0)],
        ["Nota 7.5", "Copia de consulta; fuente oficial en SIGA/PostgreSQL."],
    ], columns=["Campo", "Valor"])
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as wr:
        ctrl.to_excel(wr, sheet_name="00_CONTROL_DOCUMENTAL", index=False)
        preds.drop(columns=["razones"]).to_excel(wr, sheet_name="01_ALERTAS_ML", index=False)
        mov.to_excel(wr, sheet_name="02_MOVIMIENTOS", index=False)
        des.to_excel(wr, sheet_name="03_DESPACHOS", index=False)
        fill, fnt = PatternFill("solid", fgColor="0F2B46"), Font(bold=True, color="FFFFFF")
        for ws in wr.book.worksheets:
            ws.freeze_panes = "A2"
            ws.auto_filter.ref = ws.dimensions
            for cell in ws[1]:
                cell.fill, cell.font = fill, fnt
                cell.alignment = Alignment(vertical="center")
            for col in ws.columns:
                w = max(len(str(x.value or "")) for x in col)
                ws.column_dimensions[col[0].column_letter].width = min(max(w + 2, 11), 46)
    data = buf.getvalue()
    return data, f"{code}.xlsx", _log_export(user, "XLSX", code, {"run_id": rid}, data)

def _chart_png(mov: pd.DataFrame, preds: pd.DataFrame) -> io.BytesIO:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(8.2, 3.0))
    if len(mov):
        m = mov.copy()
        m["mes"] = pd.to_datetime(m["fecha"]).dt.strftime("%Y-%m")
        for col in ("galones_ingreso", "galones_salida"):
            m[col] = pd.to_numeric(m[col], errors="coerce").fillna(0.0)
        m.groupby("mes")[["galones_ingreso", "galones_salida"]].sum().plot(
            kind="bar", ax=ax1, color=["#0d9488", "#0f2b46"], width=0.72)
        ax1.set_title("Entradas vs Salidas (gal)", fontsize=9, fontweight="bold")
        ax1.tick_params(axis="x", rotation=35, labelsize=7)
        ax1.legend(["Ingreso", "Salida"], fontsize=7)
    if len(preds):
        cnt = preds["nivel"].value_counts()
        cols = ["#dc2626" if k == "CRITICO" else "#d97706" for k in cnt.index]
        ax2.bar(cnt.index, cnt.values, color=cols, width=0.55)
        ax2.set_title("Alertas ML por Nivel", fontsize=9, fontweight="bold")
        ax2.tick_params(labelsize=8)
    fig.tight_layout()
    out = io.BytesIO()
    fig.savefig(out, format="png", dpi=130, facecolor="white")
    plt.close(fig)
    out.seek(0)
    return out

def _load_latest_narrative(rid: int):
    try:
        with engine.connect() as c:
            q1 = text("SELECT id,proveedor,estado_revision,salida FROM ia_analysis_runs WHERE tipo_analisis='NARRATIVA_COMB_9_1' AND (salida->>'run_id'=:r OR salida->>'run_id' IS NULL) ORDER BY id DESC LIMIT 1")
            row = c.execute(q1, {"r": str(rid)}).mappings().first()
            if not row:
                q2 = text("SELECT id,proveedor,estado_revision,salida FROM ia_analysis_runs WHERE tipo_analisis='NARRATIVA_COMB_9_1' ORDER BY id DESC LIMIT 1")
                row = c.execute(q2).mappings().first()
        return dict(row) if row else None
    except Exception:
        return None

def build_combustible_pdf(run_id: int | None = None, user: str = "system"):
    mr, rid, preds, mov, _ = _load_data(run_id)
    code = f"REP-OPE-COMB-R{rid}"
    met = mr["metricas"] if isinstance(mr["metricas"], dict) else {}
    img, st, buf = _chart_png(mov, preds), getSampleStyleSheet(), io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    story = [
        Paragraph("ARECONSA S.A.S. — Informe ML de Combustible", st["Title"]),
        Paragraph(escape(f"Código: {code} | Run ML: {rid} | Usuario: {user} | {datetime.now():%Y-%m-%d %H:%M}"), st["Normal"]),
        Spacer(1, 8),
    ]
    kpis = [["Movimientos", "Despachos", "Dup. Recibo", "Diff 3.78", "Saltos", "Alertas"],
            [str(met.get(k, 0)) for k in ("movimientos_total", "despachos_total", "recibos_duplicados", "despachos_diff_conv", "cuadres_saltos", "alertas_total")]]
    kt = Table(kpis, colWidths=[90] * 6)
    kt.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f2b46")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("ALIGN", (0, 0), (-1, -1), "CENTER"), ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")), ("FONTSIZE", (0, 0), (-1, -1), 8.5)]))
    story += [kt, Spacer(1, 10), Image(img, width=530, height=194), Spacer(1, 10)]
    story.append(Paragraph("Top 25 alertas por score (detalle completo en Excel .xlsx):", st["Heading3"]))
    rows = [["Entidad", "ID", "Score", "Nivel", "Razones"]]
    for _, r in preds.head(25).iterrows():
        rows.append([str(r["entidad"]), str(r["entidad_id"]), f"{float(r['score']):.1f}", str(r["nivel"]), str(r["razones_txt"])[:65]])
    at = Table(rows, colWidths=[72, 48, 45, 60, 315])
    at.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d6fa5")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")), ("FONTSIZE", (0, 0), (-1, -1), 7.5), ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")])]))
    story += [at, Spacer(1, 8), Paragraph(escape(f"Huecos talonarios: {met.get('talonarios_huecos', [])} | Factor: {settings.liters_per_gallon} lt/gal | Nota: alertas atípicas requieren revisión humana."), st["Normal"])]
    ia = _load_latest_narrative(rid)
    if ia and isinstance(ia.get("salida"), dict):
        sal = ia["salida"]
        story += [Spacer(1, 10), Paragraph(escape(f"Análisis Ejecutivo IA (Run #{ia['id']} · {ia['proveedor']} · Estado: {ia['estado_revision']})"), st["Heading3"])]
        if sal.get("resumen_ejecutivo"):
            story.append(Paragraph(escape(str(sal["resumen_ejecutivo"])), st["Normal"]))
        for k, lbl in (("hallazgos_clave", "Hallazgo"), ("decisiones_sugeridas", "Decisión sugerida")):
            for item in (sal.get(k) or []):
                story.append(Paragraph(escape(f"• {lbl}: {item}"), st["Normal"]))
    doc.build(story)
    data = buf.getvalue()
    return data, f"{code}.pdf", _log_export(user, "PDF", code, {"run_id": rid}, data)
