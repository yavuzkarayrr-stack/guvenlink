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
from .threat_intel import run_live_threat_intel, usom_client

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
    enable_live_checks: bool = Field(
        default=False,
        description="True ise resmi USOM kara listesi, RDAP alan adı yaşı ve SSL sertifika kontrolü de çalıştırılır.",
    )


class MaskRequest(BaseModel):
    text: str = Field(..., max_length=10000, description="KVKK maskelemesi yapılacak metin.")


class PhishingReportRequest(BaseModel):
    url: str = Field(..., max_length=2048, description="İhbar edilen şüpheli URL.")
    risk_score: int = Field(..., ge=0, le=100, description="GüvenLink risk skoru.")
    reason: Optional[str] = Field(default=None, max_length=500, description="Kısa bulgu özeti (kişisel veri içermez).")


@app.post("/api/v1/report", tags=["İhbar"])
def report_phishing_endpoint(payload: PhishingReportRequest):
    """
    Anonim oltalama ihbarı oluşturur (KVKK uyumlu: kişisel veri saklamaz)
    ve resmi USOM ihbar bağlantısını döndürür.
    """
    safe_reason = mask_sensitive_data(payload.reason or "").masked_text
    return {
        "status": "received",
        "reported_url": payload.url,
        "risk_score": payload.risk_score,
        "sanitized_reason": safe_reason,
        "official_usom_portal": "https://siberguvenlik.gov.tr/ihbar",
        "personal_data_retained": False,
    }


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
    report = analyze_submission(
        text=payload.text,
        url=payload.url,
        enable_live_checks=payload.enable_live_checks,
    )
    return asdict(report)


@app.post("/api/v1/usom/sync", tags=["Tehdit İstihbaratı"])
def sync_usom_feed():
    """USOM resmi zararlı alan adı listesini güncelleyip önbelleğe alır."""
    return usom_client.sync(force=True)


@app.get("/api/v1/intel/check", tags=["Tehdit İstihbaratı"])
def live_intel_endpoint(hostname: str):
    """Tek bir alan adı için canlı USOM, RDAP domain yaşı ve SSL kontrolü yapar."""
    cleaned = hostname.strip().lower().replace("https://", "").replace("http://", "").split("/")[0]
    if not cleaned:
        raise HTTPException(status_code=400, detail="Geçerli bir hostname giriniz.")
    return asdict(run_live_threat_intel(cleaned))


# Frontend statik dosyalarını sun (varsa)
FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

    @app.get("/", include_in_schema=False)
    def serve_index():
        return FileResponse(str(FRONTEND_DIR / "index.html"))
