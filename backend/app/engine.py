"""
GüvenLink - Birleşik Çok Katmanlı Analiz Motoru
KVKK maskeleme + URL/Marka Taklidi analizi + Türkçe Sosyal Mühendislik NLP
katmanlarını birleştirir; açıklanabilir skor, insan kontrolü önerisi ve
somut kullanıcı aksiyonları üretir.
"""

from __future__ import annotations

import time
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional

from .kvkk_masker import MaskResult, mask_sensitive_data
from .nlp_analyzer import NlpAnalysisResult, analyze_turkish_text
from .threat_intel import run_live_threat_intel
from .url_analyzer import UrlAnalysisResult, analyze_url, extract_urls


@dataclass
class AnalysisReport:
    risk_score: int
    risk_level: str  # "Düşük Risk", "Şüpheli (İnsan Kontrolü Önerilir)", "Yüksek Risk (Oltalama Şüphesi)"
    risk_code: str   # "LOW", "MEDIUM", "HIGH"
    confidence: float
    summary: str
    human_review_required: bool
    recommended_actions: List[str]
    kvkk_masking: Dict[str, Any]
    layer_scores: Dict[str, int]
    url_results: List[Dict[str, Any]]
    nlp_findings: List[Dict[str, Any]]
    processing_ms: float


def _build_actions(risk_code: str, has_urls: bool, matched_brands: List[str]) -> List[str]:
    if risk_code == "HIGH":
        actions = [
            "Bu bağlantıya kesinlikle tıklamayın; açtıysanız şifre, TC kimlik veya kart bilgisi girmeyin.",
            "Mesajı gönderen numarayı/adresi engelleyin ve silin.",
        ]
        if matched_brands:
            actions.append(
                f"İşlemi kontrol etmek için {', '.join(matched_brands)} resmi mobil uygulamasını "
                "veya tarayıcıya kendiniz yazdığınız resmi adresi kullanın."
            )
        else:
            actions.append("İlgili kurum veya bankayı yalnızca resmi telefon numarasından arayarak teyit edin.")
        actions.append("Bilgi girdiyseniz hemen kartınızı geçici olarak kapatın ve şifrelerinizi değiştirin.")
        return actions

    if risk_code == "MEDIUM":
        actions = [
            "Kesin bir tehdit doğrulanmasa da şüpheli göstergeler mevcut; temkinli yaklaşın.",
            "Mesajdaki bağlantı yerine ilgili kurumun resmi uygulamasından veya web sitesinden kontrol yapın.",
        ]
        if has_urls:
            actions.append("Alan adını karakter karakter kontrol edin; kısaltılmış veya tanımadığınız adreslerde giriş yapmayın.")
        return actions

    return [
        "Belirgin bir oltalama göstergesi tespit edilmedi.",
        "Yine de şifre veya ödeme bilgisi girmeden önce tarayıcı adres çubuğundaki alan adını ve HTTPS kilidini doğrulayın.",
    ]


def analyze_submission(
    text: Optional[str] = None,
    url: Optional[str] = None,
    enable_live_checks: bool = False,
) -> AnalysisReport:
    """
    Kullanıcıdan gelen metin (SMS/e-posta) ve/veya URL girdisini uçtan uca analiz eder.
    enable_live_checks=True ise resmi USOM listesi, RDAP domain yaşı ve SSL kontrolü de eklenir.
    """
    t0 = time.perf_counter()

    raw_text = (text or "").strip()
    raw_url = (url or "").strip()

    # 1. KVKK Maskeleme (metin içindeki kişisel verileri analiz öncesinde anonimleştir)
    mask_result: MaskResult = mask_sensitive_data(raw_text)
    safe_text = mask_result.masked_text

    # 2. URL çıkarımı ve analizi
    urls_to_check: List[str] = []
    if raw_url:
        urls_to_check.append(raw_url)
    for extracted in extract_urls(safe_text):
        if extracted.lower() not in [u.lower() for u in urls_to_check]:
            urls_to_check.append(extracted)

    url_analyses: List[UrlAnalysisResult] = [analyze_url(u) for u in urls_to_check]

    # 2b. İsteğe bağlı Canlı Tehdit İstihbaratı (USOM + RDAP Domain Yaşı + SSL)
    if enable_live_checks:
        for ua in url_analyses:
            if ua.hostname and not ua.is_official_tr_brand:
                intel = run_live_threat_intel(ua.hostname)
                if intel.findings:
                    ua.findings.extend(intel.findings)
                    ua.score = min(100, ua.score + intel.score_delta)

    # 3. Türkçe Sosyal Mühendislik NLP analizi (sadece metin varsa)
    nlp_result: NlpAnalysisResult = analyze_turkish_text(safe_text) if safe_text else NlpAnalysisResult(score=0)

    # 4. Katmanları birleştirme
    max_url_score = max((u.score for u in url_analyses), default=0)
    nlp_score = nlp_result.score
    all_official_urls = bool(url_analyses) and all(u.is_official_tr_brand for u in url_analyses)
    any_impersonation = any(
        f.code in ("BRAND_IMPERSONATION", "TYPOSQUATTING", "FAKE_GOV_TR", "HOMOGRAPH_PUNYCODE")
        for u in url_analyses
        for f in u.findings
    )

    if url_analyses and safe_text:
        if all_official_urls and nlp_score < 55:
            # Gerçek resmi alan adı içeren bilgilendirme mesajlarında yanlış alarmı önle
            combined = int(round(max_url_score * 0.4 + nlp_score * 0.35))
        elif any_impersonation:
            # Marka taklidi varsa yüksek ağırlık
            combined = min(100, int(round(max(max_url_score, max_url_score * 0.72 + nlp_score * 0.45))))
        else:
            combined = min(100, int(round(max_url_score * 0.6 + nlp_score * 0.55)))
    elif url_analyses:
        combined = max_url_score
    else:
        combined = nlp_score

    # 5. Risk sınıflandırması ve insan kontrolü (Human-in-the-Loop)
    if combined >= 60:
        risk_code = "HIGH"
        risk_level = "Yüksek Risk (Oltalama Şüphesi)"
        human_review = False
        confidence = min(0.97, round(0.75 + (combined - 60) * 0.0055, 2))
    elif combined >= 30:
        risk_code = "MEDIUM"
        risk_level = "Şüpheli (İnsan Kontrolü Önerilir)"
        human_review = True
        confidence = round(0.62 + (combined - 30) * 0.004, 2)
    else:
        risk_code = "LOW"
        risk_level = "Düşük Risk"
        human_review = False
        confidence = min(0.95, round(0.88 - combined * 0.005, 2))

    # 6. Sade Türkçe özet
    matched_brands = sorted(
        {u.matched_brand for u in url_analyses if u.matched_brand and not u.is_official_tr_brand}
    )
    if risk_code == "HIGH":
        if matched_brands:
            summary = (
                f"Bu içerik {', '.join(matched_brands)} taklidi ve oltalama göstergeleri taşıyor "
                f"(Risk Skoru: {combined}/100). Bağlantıya tıklamamanız önerilir."
            )
        else:
            summary = (
                f"İçerikte güçlü oltalama ve sosyal mühendislik göstergeleri tespit edildi "
                f"(Risk Skoru: {combined}/100)."
            )
    elif risk_code == "MEDIUM":
        summary = (
            f"Bazı şüpheli işaretler bulundu (Risk Skoru: {combined}/100). "
            "Hatalı karar riskine karşı işlemi resmi kanallardan manuel doğrulamanız önerilir."
        )
    else:
        if all_official_urls:
            official_names = sorted({u.matched_brand for u in url_analyses if u.matched_brand})
            summary = (
                f"Bağlantı doğrulanmış resmi alan adı ({', '.join(official_names)}) ile eşleşiyor "
                f"ve belirgin bir tehdit tespit edilmedi (Risk Skoru: {combined}/100)."
            )
        else:
            summary = f"Belirgin bir oltalama göstergesi tespit edilmedi (Risk Skoru: {combined}/100)."

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

    return AnalysisReport(
        risk_score=combined,
        risk_level=risk_level,
        risk_code=risk_code,
        confidence=confidence,
        summary=summary,
        human_review_required=human_review,
        recommended_actions=_build_actions(risk_code, bool(url_analyses), matched_brands),
        kvkk_masking={
            "masked_text": safe_text,
            "counts": mask_result.counts,
            "total_masked": mask_result.total_masked,
            "data_retained": False,
        },
        layer_scores={
            "url_layer": max_url_score,
            "nlp_layer": nlp_score,
            "combined": combined,
        },
        url_results=[
            {
                "url": u.url,
                "hostname": u.hostname,
                "score": u.score,
                "is_official_tr_brand": u.is_official_tr_brand,
                "matched_brand": u.matched_brand,
                "findings": [asdict(f) for f in u.findings],
            }
            for u in url_analyses
        ],
        nlp_findings=[asdict(f) for f in nlp_result.findings],
        processing_ms=elapsed_ms,
    )
