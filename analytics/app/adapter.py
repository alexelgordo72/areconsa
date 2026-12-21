import httpx
from .config import settings

async def call_llm(system_prompt: str, payload: str) -> dict:
    p = (settings.llm_provider or "none").lower()
    if p == "none":
        return {"provider": "none", "model": "", "text": ""}
    async with httpx.AsyncClient(timeout=60) as cli:
        if p == "gemini" and settings.llm_api_key and settings.llm_model:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.llm_model}:generateContent"
            r = await cli.post(url, params={"key": settings.llm_api_key}, json={
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"parts": [{"text": payload}]}],
            })
            r.raise_for_status()
            txt = r.json()["candidates"][0]["content"]["parts"][0]["text"]
            return {"provider": p, "model": settings.llm_model, "text": txt}
        raise RuntimeError(f"Proveedor no configurado: {p}")
