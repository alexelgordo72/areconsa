from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import Response
from sqlalchemy import text
from .config import settings
from .db import engine
from .exporters import build_combustible_pdf, build_combustible_xlsx
from .ml_combustible import run_combustible_ml

app = FastAPI(title="ARECONSA Analytics", version="0.3.0")

def _chk(tok: str | None):
    if settings.internal_token and tok != settings.internal_token:
        raise HTTPException(status_code=403, detail="Token interno inválido")

@app.get("/health")
def health():
    return {"status": "ok", "llm_provider": settings.llm_provider, "liters_per_gallon": settings.liters_per_gallon}

@app.post("/api/v1/ml/combustible/run")
def ml_comb(saldo_inicial: float = 0.0, x_internal_token: str | None = Header(default=None), x_user: str = Header(default="system")):
    _chk(x_internal_token)
    return run_combustible_ml(user=x_user, saldo_inicial=saldo_inicial)

@app.get("/api/v1/ml/combustible/latest")
def ml_latest(x_internal_token: str | None = Header(default=None)):
    _chk(x_internal_token)
    with engine.connect() as c:
        r = c.execute(text("SELECT id,modelo,version,filas_usadas,metricas,created_at FROM ml_model_runs WHERE modelo='comb_ml_n1' ORDER BY id DESC LIMIT 1")).mappings().first()
    return dict(r) if r else {"run": None}

@app.get("/api/v1/export/combustible/xlsx")
def exp_xlsx(run_id: int | None = None, x_internal_token: str | None = Header(default=None), x_user: str = Header(default="system")):
    _chk(x_internal_token)
    data, fn, sha = build_combustible_xlsx(run_id, x_user)
    return Response(data, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": f'attachment; filename="{fn}"', "X-SHA256": sha})

@app.get("/api/v1/export/combustible/pdf")
def exp_pdf(run_id: int | None = None, x_internal_token: str | None = Header(default=None), x_user: str = Header(default="system")):
    _chk(x_internal_token)
    data, fn, sha = build_combustible_pdf(run_id, x_user)
    return Response(data, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{fn}"', "X-SHA256": sha})

from .ai_processors import analyze_nc, narrate_combustible, run_preaudit

@app.post("/api/v1/ai/nc/{codigo_nc}")
async def ai_nc(codigo_nc: str, x_internal_token: str | None = Header(default=None)):
    _chk(x_internal_token)
    try: return await analyze_nc(codigo_nc)
    except ValueError as e: raise HTTPException(status_code=404, detail=str(e))

@app.post("/api/v1/ai/combustible/narrative")
async def ai_narr(run_id: int | None = None, x_internal_token: str | None = Header(default=None)):
    _chk(x_internal_token)
    try: return await narrate_combustible(run_id)
    except ValueError as e: raise HTTPException(status_code=404, detail=str(e))

@app.post("/api/v1/ai/preaudit")
async def ai_pre(x_internal_token: str | None = Header(default=None)):
    _chk(x_internal_token)
    return await run_preaudit()

from pydantic import BaseModel

class ReviewBody(BaseModel):
    estado_revision: str

@app.get("/api/v1/ai/runs")
def ai_runs(limit: int = 20, x_internal_token: str | None = Header(default=None)):
    _chk(x_internal_token)
    lim = max(1, min(int(limit), 100))
    with engine.connect() as c:
        rows = c.execute(text(
            "SELECT id,tipo_analisis,prompt_version,proveedor,modelo,estado_revision,revisado_por,salida,created_at "
            "FROM ia_analysis_runs ORDER BY id DESC LIMIT :l"
        ), {"l": lim}).mappings().all()
    return {"items": [dict(r) for r in rows]}

@app.patch("/api/v1/ai/runs/{ia_id}")
def ai_review(ia_id: int, body: ReviewBody, x_internal_token: str | None = Header(default=None), x_user: str = Header(default="system")):
    _chk(x_internal_token)
    est = body.estado_revision.strip().upper()
    if est not in ("APROBADO", "DESCARTADO", "BORRADOR"):
        raise HTTPException(status_code=400, detail="estado_revision invalido")
    with engine.begin() as c:
        r = c.execute(text(
            "UPDATE ia_analysis_runs SET estado_revision=:e, revisado_por=:u WHERE id=:i "
            "RETURNING id,estado_revision,revisado_por"
        ), {"e": est, "u": x_user, "i": ia_id}).mappings().first()
    if not r:
        raise HTTPException(status_code=404, detail="ia_analysis_runs no encontrado")
    return dict(r)
