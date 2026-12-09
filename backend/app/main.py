"""
GüvenLink - FastAPI REST API Sunucusu
Uç noktalar:
  - GET  /api/v1/health   : Servis sağlık kontrolü
  - POST /api/v1/mask     : KVKK kişisel veri maskeleme
  - POST /api/v1/analyze  : Çok katmanlı URL + Türkçe SMS/E-posta oltalama analizi
  - GET  /docs            : Otomatik OpenAPI / Swagger dokümantasyonu
"""

from __future__ import annotations

from dataclasses import asdict
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .engine import analyze_submission
from .kvkk_masker import mask_sensitive_data

app = FastAPI(
    title="GüvenLink API",
    description=(
        "Türkçe odaklı, KVKK uyumlu çok katmanlı oltalama (phishing) ve "
        "sosyal mühendislik analiz motoru."
    ),
    version="1.0.0-mvp",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    text: Optional[str] = Field(
        default=None,
        max_length=10000,
        description="Analiz edilecek SMS, e-posta veya sayfa metni.",
    )
    url: Optional[str] = Field(
        default=None,
        max_length=2048,
        description="Doğrudan analiz edilecek bağlantı (URL).",
    )


class MaskRequest(BaseModel):
    text: str = Field(..., max_length=10000, description="KVKK maskelemesi yapılacak metin.")


@app.get("/api/v1/health", tags=["Sistem"])
def health_check():
    return {
        "status": "ok",
        "service": "GüvenLink",
        "version": "1.0.0-mvp",
        "data_retention": "zero (stateless / KVKK uyumlu)",
    }


@app.post("/api/v1/mask", tags=["KVKK"])
def mask_endpoint(payload: MaskRequest):
    res = mask_sensitive_data(payload.text)
    return {
        "masked_text": res.masked_text,
        "counts": res.counts,
        "total_masked": res.total_masked,
        "data_retained": False,
    }


@app.post("/api/v1/analyze", tags=["Analiz"])
def analyze_endpoint(payload: AnalyzeRequest):
    if not (payload.text and payload.text.strip()) and not (payload.url and payload.url.strip()):
        raise HTTPException(
            status_code=400,
            detail="Analiz için en az bir 'text' veya 'url' alanı sağlanmalıdır.",
        )
    report = analyze_submission(text=payload.text, url=payload.url)
    return asdict(report)


# Frontend statik dosyalarını sun (varsa)
FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

    @app.get("/", include_in_schema=False)
    def serve_index():
        return FileResponse(str(FRONTEND_DIR / "index.html"))
