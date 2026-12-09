"""
GüvenLink - Türkçe Sosyal Mühendislik ve Oltalama NLP Analiz Motoru
Türkçe SMS, e-posta ve web metinlerindeki manipülasyon kalıplarını
(aciliyet, korku/icra baskısı, sahte ödül/iade, kimlik/kart talebi,
kargo tuzağı, resmi kurum taklidi) analiz eder ve açıklanabilir gerekçe üretir.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Dict, List, Tuple


def _tr_normalize(text: str) -> str:
    """Türkçe karakterleri sadeleştirerek küçük harfe çevirir (eşleşme dayanıklılığı için)."""
    lowered = text.replace("İ", "i").replace("I", "ı").lower()
    mapping = str.maketrans("çğıöşü", "cgiosu")
    return lowered.translate(mapping)


@dataclass
class NlpFinding:
    category: str
    title: str
    detail: str
    matched_terms: List[str]
    weight: int
    severity: str


@dataclass
class NlpAnalysisResult:
    score: int
    categories_triggered: List[str] = field(default_factory=list)
    findings: List[NlpFinding] = field(default_factory=list)


# (kategori_kodu, başlık, açıklama, temel_ağırlık, anahtar_kalıplar)
SOCIAL_ENGINEERING_PATTERNS: List[Tuple[str, str, str, int, List[str]]] = [
    (
        "URGENCY",
        "Aciliyet ve Süre Baskısı",
        "Kullanıcının düşünmeden hızlıca tıklamasını sağlamak için yapay zaman baskısı oluşturuluyor.",
        18,
        [
            "son gun", "son saat", "acil", "hemen", "derhal", "24 saat icinde",
            "12 saat icinde", "bugun son", "sureniz doluyor", "iptal edilecek",
            "askiya alinacak", "kapatilacak", "bloke edilecek", "kisitlanacak",
            "son uyari", "gecikmeden", "vakit kaybetmeden",
        ],
    ),
    (
        "FEAR_LEGAL",
        "Korku, İcra ve Hukuki Tehdit Dili",
        "Hukuki yaptırım, icra veya ceza tehdidiyle panik oluşturma taktiği tespit edildi.",
        24,
        [
            "icra takibi", "icra dosyasi", "hakkınızda dava", "hakkinizda dava",
            "uzlasma dosyasi", "ceza davasi", "hapis cezasi", "haciz",
            "avukatlik burosu", "hukuk burosu", "adli islem", "trafik cezasi",
            "vergi borcu", "odeme emri", "yasal islem baslatilacak",
        ],
    ),
    (
        "CREDENTIAL_HARVEST",
        "Şifre, Kart veya Kimlik Bilgisi Talebi",
        "Metin hassas hesap bilgilerini, şifre veya kart verilerini doğrulama/güncelleme bahanesiyle istiyor.",
        26,
        [
            "kart bilgilerinizi", "sifrenizi guncelleyin", "hesabinizi dogrulayin",
            "kimlik dogrulama", "kartiniz bloke", "hesabiniz askiya",
            "guvenlik dogrulamasi", "mobil bankacilik", "musteri numaraniz",
            "cvv", "son kullanma", "giris yapin", "bilgilerinizi guncelleyin",
            "onay kodu", "iban guncelle",
        ],
    ),
    (
        "DELIVERY_SCAM",
        "Kargo / Gümrük / HGS Tuzağı",
        "Sahte teslimat, eksik adres veya küçük ücret ödemesi bahanesiyle bağlantı tıklatılmaya çalışılıyor.",
        22,
        [
            "adresiniz eksik", "adres yetersiz", "teslim edilemedi",
            "kargonuz bekliyor", "gonderiniz iade", "gumruk ucreti",
            "dagitim merkezinde", "yeniden gonderim", "hgs borc",
            "gecis ihlali", "otoyol borcu", "ptt kargo",
        ],
    ),
    (
        "REWARD_REFUND",
        "Sahte Ödül, İade veya Destek Vaadi",
        "Beklenmedik para iadesi, promosyon veya yardım vaadiyle kullanıcıyı çekme taktiği tespit edildi.",
        20,
        [
            "kazandiniz", "hediye ceki", "para iadesi", "vergi iadesi",
            "aidat iadesi", "kart aidati", "destek odemesi", "sosyal yardim",
            "faizsiz kredi", "ucretsiz hak", "puanlariniz silinecek",
            "bonus kazan", "cekilis sonucu", "tutar hesabinizda",
        ],
    ),
    (
        "OFFICIAL_LURE",
        "Resmi Kurum veya Banka Adı Kullanımı",
        "Mesaj güven kazanmak için devlet kurumu, banka veya büyük bir platform adını kullanıyor.",
        14,
        [
            "e-devlet", "edevlet", "uyap", "gib", "sgk", "ptt", "hgs",
            "ziraat", "is bankasi", "garanti", "yapi kredi", "akbank",
            "vakifbank", "halkbank", "papara", "trendyol", "sahibinden",
        ],
    ),
    (
        "ACTION_BAIT",
        "Bağlantıya Tıklama / İşlem Yönlendirmesi",
        "Mesaj kullanıcıyı doğrudan bir bağlantıya tıklamaya veya ödeme/onay yapmaya yönlendiriyor.",
        10,
        [
            "tiklayiniz", "tiklayin", "baglantiya", "linke tikla",
            "linkten", "adresinden", "buradan", "odeme yapin",
            "sorgulamak icin", "iptal etmek icin", "incelemek icin",
        ],
    ),
]


def analyze_turkish_text(text: str) -> NlpAnalysisResult:
    """Türkçe metni sosyal mühendislik göstergeleri açısından analiz eder."""
    if not text or not text.strip():
        return NlpAnalysisResult(score=0)

    norm = _tr_normalize(text)
    findings: List[NlpFinding] = []
    categories: List[str] = []
    score = 0

    for code, title, detail, base_weight, patterns in SOCIAL_ENGINEERING_PATTERNS:
        matched = []
        for pat in patterns:
            pat_norm = _tr_normalize(pat)
            if pat_norm in norm:
                matched.append(pat)
        if matched:
            categories.append(code)
            bonus = min(10, (len(matched) - 1) * 4)
            w = base_weight + bonus
            score += w
            severity = "high" if w >= 24 else ("medium" if w >= 16 else "low")
            findings.append(
                NlpFinding(
                    category=code,
                    title=title,
                    detail=detail,
                    matched_terms=matched[:5],
                    weight=w,
                    severity=severity,
                )
            )

    # Sinerji kuralı: Resmi kurum/banka adı + aciliyet/korku/kimlik talebi birlikteyse risk artar
    high_pressure = any(c in categories for c in ("URGENCY", "FEAR_LEGAL", "CREDENTIAL_HARVEST", "DELIVERY_SCAM"))
    if "OFFICIAL_LURE" in categories and high_pressure:
        score += 12
        findings.append(
            NlpFinding(
                category="COMBINED_PATTERN",
                title="Yüksek Riskli Sosyal Mühendislik Kombinasyonu",
                detail="Resmi kurum/banka adı ile aciliyet, korku veya bilgi talebi aynı mesajda birleştirilmiş.",
                matched_terms=[],
                weight=12,
                severity="high",
            )
        )

    # Aşırı büyük harf / ünlem kullanımı (panik tonu)
    letters = [c for c in text if c.isalpha()]
    upper_ratio = (sum(1 for c in letters if c.isupper()) / len(letters)) if len(letters) >= 20 else 0.0
    if upper_ratio > 0.45 or text.count("!") >= 3:
        score += 8
        findings.append(
            NlpFinding(
                category="PANIC_STYLE",
                title="Dikkat Çekici / Panik Oluşturan Yazım Biçimi",
                detail="Aşırı büyük harf veya çoklu ünlem kullanımı, kullanıcıyı acele ettirmeye yönelik tipik bir işarettir.",
                matched_terms=[],
                weight=8,
                severity="low",
            )
        )

    return NlpAnalysisResult(
        score=min(100, score),
        categories_triggered=categories,
        findings=findings,
    )
