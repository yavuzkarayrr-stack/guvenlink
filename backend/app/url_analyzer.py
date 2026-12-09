"""
GüvenLink - URL, Alan Adı ve Yerel Marka Taklidi (Typosquatting) Analiz Motoru
Türkiye'deki resmi kurum, banka, kargo ve e-ticaret markalarına yönelik
taklit alan adlarını, homograph/punycode saldırılarını ve yapısal anomalileri tespit eder.
"""

from __future__ import annotations

import ipaddress
import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from urllib.parse import urlparse


# Türkiye'de en çok taklit edilen resmi kurum, banka, kargo ve platformlar
TR_PROTECTED_BRANDS: Dict[str, List[str]] = {
    "e-Devlet": ["turkiye.gov.tr", "giris.turkiye.gov.tr"],
    "GİB / Vergi Dairesi": ["gib.gov.tr", "ivd.gib.gov.tr", "dijital.gib.gov.tr"],
    "UYAP": ["uyap.gov.tr", "vatandas.uyap.gov.tr"],
    "PTT": ["ptt.gov.tr", "gonderitakip.ptt.gov.tr"],
    "HGS / KGM": ["hgsmusteri.ptt.gov.tr", "kgm.gov.tr"],
    "SGK": ["sgk.gov.tr"],
    "Ziraat Bankası": ["ziraatbank.com.tr"],
    "İş Bankası": ["isbank.com.tr"],
    "Garanti BBVA": ["garantibbva.com.tr"],
    "Yapı Kredi": ["yapikredi.com.tr"],
    "Akbank": ["akbank.com"],
    "VakıfBank": ["vakifbank.com.tr"],
    "Halkbank": ["halkbank.com.tr"],
    "QNB Finansbank": ["qnb.com.tr", "qnbfinansbank.com"],
    "DenizBank": ["denizbank.com"],
    "Enpara": ["qnbfinansbank.enpara.com", "enpara.com"],
    "Papara": ["papara.com"],
    "Yurtiçi Kargo": ["yurticikargo.com"],
    "Aras Kargo": ["araskargo.com.tr"],
    "MNG Kargo": ["mngkargo.com.tr"],
    "Sürat Kargo": ["suratkargo.com.tr"],
    "Trendyol": ["trendyol.com"],
    "Hepsiburada": ["hepsiburada.com"],
    "Sahibinden": ["sahibinden.com"],
    "THY": ["turkishairlines.com"],
}

# Marka adı anahtar kelimeleri -> resmi kök alan adları
BRAND_KEYWORDS: Dict[str, Tuple[str, List[str]]] = {
    "edevlet": ("e-Devlet", ["turkiye.gov.tr"]),
    "turkiyegov": ("e-Devlet", ["turkiye.gov.tr"]),
    "turkiye-gov": ("e-Devlet", ["turkiye.gov.tr"]),
    "uyap": ("UYAP", ["uyap.gov.tr"]),
    "gib": ("GİB", ["gib.gov.tr"]),
    "ptt": ("PTT", ["ptt.gov.tr"]),
    "hgs": ("HGS / PTT", ["ptt.gov.tr", "kgm.gov.tr"]),
    "ziraat": ("Ziraat Bankası", ["ziraatbank.com.tr"]),
    "isbank": ("İş Bankası", ["isbank.com.tr"]),
    "garanti": ("Garanti BBVA", ["garantibbva.com.tr"]),
    "yapikredi": ("Yapı Kredi", ["yapikredi.com.tr"]),
    "akbank": ("Akbank", ["akbank.com"]),
    "vakifbank": ("VakıfBank", ["vakifbank.com.tr"]),
    "halkbank": ("Halkbank", ["halkbank.com.tr"]),
    "finansbank": ("QNB Finansbank", ["qnb.com.tr", "qnbfinansbank.com"]),
    "denizbank": ("DenizBank", ["denizbank.com"]),
    "enpara": ("Enpara", ["enpara.com", "qnbfinansbank.enpara.com"]),
    "papara": ("Papara", ["papara.com"]),
    "yurtici": ("Yurtiçi Kargo", ["yurticikargo.com"]),
    "araskargo": ("Aras Kargo", ["araskargo.com.tr"]),
    "mngkargo": ("MNG Kargo", ["mngkargo.com.tr"]),
    "suratkargo": ("Sürat Kargo", ["suratkargo.com.tr"]),
    "trendyol": ("Trendyol", ["trendyol.com"]),
    "hepsiburada": ("Hepsiburada", ["hepsiburada.com"]),
    "sahibinden": ("Sahibinden", ["sahibinden.com"]),
}

SUSPICIOUS_TLDS = {
    ".xyz", ".top", ".click", ".gq", ".tk", ".ml", ".cf", ".ga", ".buzz",
    ".icu", ".work", ".club", ".online", ".site", ".live", ".info", ".vip",
    ".shop", ".pro", ".cfd", ".sbs", ".cc", ".ru", ".pw",
}

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "cutt.ly", "rb.gy", "shorturl.at", "rebrand.ly", "lnkd.in", "t.ly",
}

SUSPICIOUS_PATH_TOKENS = [
    "giris", "login", "dogrula", "verify", "odeme", "payment", "kart",
    "card", "iade", "refund", "icra", "ceza", "borc", "guncelle", "update",
    "guvenlik", "security", "hesap", "account", "sifre", "password", "destek",
    "teslimat", "kargo", "adres", "onay", "kampanya", "hediye",
]

URL_EXTRACT_RE = re.compile(
    r"(?:https?://|www\.)[^\s<>\"'()]+|\b(?:[a-zA-Z0-9-]+\.)+(?:com|net|org|gov|edu|tr|xyz|top|click|site|online|info|icu|vip|shop|ly|co|io|me|cc|ru|pro|cfd|sbs)(?:/[^\s<>\"'()]*)?",
    re.IGNORECASE,
)


@dataclass
class UrlFinding:
    code: str
    title: str
    detail: str
    weight: int
    severity: str  # "info", "low", "medium", "high"


@dataclass
class UrlAnalysisResult:
    url: str
    normalized_url: str
    hostname: str
    score: int
    is_official_tr_brand: bool
    matched_brand: Optional[str] = None
    findings: List[UrlFinding] = field(default_factory=list)


def extract_urls(text: str) -> List[str]:
    """Metin içindeki tüm URL'leri ayıklar."""
    raw_matches = URL_EXTRACT_RE.findall(text or "")
    cleaned: List[str] = []
    seen = set()
    for m in raw_matches:
        u = m.rstrip(".,;:!?)]}\"'")
        if "@" in u and "://" not in u:
            continue
        key = u.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(u)
    return cleaned


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _normalize_leet(s: str) -> str:
    """0->o, 1->l, 3->e, 5->s gibi harf hilelerini normalize eder."""
    table = str.maketrans({"0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t"})
    return s.lower().translate(table)


def _get_registrable_domain(hostname: str) -> str:
    """Basit ve güvenilir kök alan adı çıkarıcı (.com.tr, .gov.tr destekli)."""
    parts = [p for p in hostname.lower().strip(".").split(".") if p]
    if len(parts) <= 2:
        return ".".join(parts)
    two_level_tr = {"com.tr", "gov.tr", "edu.tr", "org.tr", "net.tr", "bel.tr", "pol.tr", "k12.tr", "av.tr"}
    last_two = ".".join(parts[-2:])
    if last_two in two_level_tr and len(parts) >= 3:
        return ".".join(parts[-3:])
    return last_two


def _is_official_domain(hostname: str, official_domains: List[str]) -> bool:
    host = hostname.lower().strip(".")
    for off in official_domains:
        if host == off or host.endswith("." + off):
            return True
    return False


def analyze_url(raw_url: str) -> UrlAnalysisResult:
    """Tek bir URL'yi çok katmanlı kurallar ve marka taklidi kontrolü ile analiz eder."""
    normalized = raw_url.strip()
    if not re.match(r"^https?://", normalized, re.IGNORECASE):
        normalized = "http://" + normalized

    parsed = urlparse(normalized)
    hostname = (parsed.hostname or "").lower().strip(".")
    path_and_query = (parsed.path or "") + ("?" + parsed.query if parsed.query else "")
    findings: List[UrlFinding] = []
    score = 0

    if not hostname:
        return UrlAnalysisResult(
            url=raw_url,
            normalized_url=normalized,
            hostname="",
            score=0,
            is_official_tr_brand=False,
        )

    # 0. Bilinen resmi Türkiye markası mı?
    for brand_name, official_domains in TR_PROTECTED_BRANDS.items():
        if _is_official_domain(hostname, official_domains):
            if parsed.scheme == "http" and raw_url.lower().startswith("http://"):
                findings.append(
                    UrlFinding(
                        code="HTTP_NO_TLS",
                        title="Şifresiz HTTP Bağlantısı",
                        detail="Resmi alan adı olsa bile bağlantı HTTPS yerine şifresiz HTTP kullanıyor.",
                        weight=10,
                        severity="low",
                    )
                )
                score += 10
            else:
                findings.append(
                    UrlFinding(
                        code="OFFICIAL_TR_BRAND",
                        title=f"Doğrulanmış Resmi Alan Adı ({brand_name})",
                        detail=f"'{hostname}' alan adı {brand_name} resmi alan adı listesiyle eşleşmektedir.",
                        weight=0,
                        severity="info",
                    )
                )
            return UrlAnalysisResult(
                url=raw_url,
                normalized_url=normalized,
                hostname=hostname,
                score=score,
                is_official_tr_brand=True,
                matched_brand=brand_name,
                findings=findings,
            )

    registrable = _get_registrable_domain(hostname)
    domain_label = registrable.split(".")[0]
    norm_host = _normalize_leet(hostname)
    norm_label = _normalize_leet(domain_label)
    matched_brand: Optional[str] = None

    # 1. IP adresi ile doğrudan erişim
    try:
        ipaddress.ip_address(hostname)
        findings.append(
            UrlFinding(
                code="IP_URL",
                title="Alan Adı Yerine Doğrudan IP Adresi",
                detail=f"Bağlantı alan adı yerine doğrudan IP adresi ({hostname}) kullanıyor; kurumsal hizmetler bu yöntemi kullanmaz.",
                weight=35,
                severity="high",
            )
        )
        score += 35
    except ValueError:
        pass

    # 2. Punycode / Homograph (IDN) saldırısı
    if "xn--" in hostname or any(ord(ch) > 127 for ch in hostname):
        findings.append(
            UrlFinding(
                code="HOMOGRAPH_PUNYCODE",
                title="Punycode / Benzer Karakter (Homograph) Riski",
                detail="Alan adında uluslararası/benzer görünüşlü karakter kodlaması (xn-- veya ASCII dışı karakter) tespit edildi.",
                weight=35,
                severity="high",
            )
        )
        score += 35

    # 3. URL Kısaltıcı kullanımı
    if registrable in URL_SHORTENERS:
        findings.append(
            UrlFinding(
                code="URL_SHORTENER",
                title="Kısaltılmış Bağlantı (Hedef Gizli)",
                detail=f"'{registrable}' gibi kısaltma servisleri gerçek hedef siteyi gizlemek için oltalama saldırılarında sıkça kullanılır.",
                weight=22,
                severity="medium",
            )
        )
        score += 22

    # 4. Yerel kurum/banka anahtar kelime taklidi (subdomain veya domain içinde)
    compact_host = re.sub(r"[^a-z0-9]", "", norm_host)
    for kw, (brand_name, official_domains) in BRAND_KEYWORDS.items():
        kw_clean = kw.replace("-", "")
        if kw_clean in compact_host and not _is_official_domain(hostname, official_domains):
            matched_brand = brand_name
            findings.append(
                UrlFinding(
                    code="BRAND_IMPERSONATION",
                    title=f"Marka / Kurum Taklidi Şüphesi ({brand_name})",
                    detail=(
                        f"Bağlantı '{brand_name}' adını içeriyor ancak resmi alan adı "
                        f"({', '.join(official_domains)}) üzerinde barınmıyor."
                    ),
                    weight=42,
                    severity="high",
                )
            )
            score += 42
            break

    # 5. Levenshtein Typosquatting (harf değiştirme/eksiltme taklidi)
    if not matched_brand and len(norm_label) >= 5:
        for brand_name, official_domains in TR_PROTECTED_BRANDS.items():
            for off in official_domains:
                off_label = off.split(".")[0]
                if len(off_label) < 5:
                    continue
                dist = _levenshtein(norm_label, off_label)
                if 1 <= dist <= 2:
                    matched_brand = brand_name
                    findings.append(
                        UrlFinding(
                            code="TYPOSQUATTING",
                            title=f"Harf Benzerliği (Typosquatting) - {brand_name}",
                            detail=(
                                f"'{domain_label}' alan adı, resmi '{off}' adresine {dist} harf "
                                f"farkla çok benziyor; kullanıcıyı yanıltma amaçlı olabilir."
                            ),
                            weight=40,
                            severity="high",
                        )
                    )
                    score += 40
                    break
            if matched_brand:
                break

    # 6. Sahte .gov.tr / .com.tr alt alan adı hilesi
    if ("gov-tr" in hostname or "gov.tr." in hostname or "com-tr" in hostname) and not hostname.endswith(".gov.tr"):
        findings.append(
            UrlFinding(
                code="FAKE_GOV_TR",
                title="Sahte Resmi Uzantı Aldatmacası",
                detail="Alan adında 'gov.tr' veya 'gov-tr' ifadesi geçiyor ancak site gerçek bir .gov.tr uzantısında değil.",
                weight=38,
                severity="high",
            )
        )
        score += 38

    # 7. Şüpheli TLD (uzantı)
    for tld in SUSPICIOUS_TLDS:
        if hostname.endswith(tld):
            findings.append(
                UrlFinding(
                    code="SUSPICIOUS_TLD",
                    title=f"Yüksek Riskli Alan Adı Uzantısı ({tld})",
                    detail=f"'{tld}' uzantısı düşük maliyetli olduğu için oltalama kampanyalarında yoğun biçimde kullanılmaktadır.",
                    weight=20,
                    severity="medium",
                )
            )
            score += 20
            break

    # 8. Aşırı alt alan adı veya tire kullanımı
    dot_count = hostname.count(".")
    hyphen_count = hostname.count("-")
    if dot_count >= 3:
        findings.append(
            UrlFinding(
                code="EXCESSIVE_SUBDOMAINS",
                title="Karmaşık / Çok Katmanlı Alt Alan Adı",
                detail=f"Alan adında {dot_count} adet nokta bulunuyor; gerçek kök alan adını ({registrable}) gizlemek için kullanılabilir.",
                weight=15,
                severity="medium",
            )
        )
        score += 15
    if hyphen_count >= 2:
        findings.append(
            UrlFinding(
                code="EXCESSIVE_HYPHENS",
                title="Çok Sayıda Tire (-) İçeren Alan Adı",
                detail=f"Alan adında {hyphen_count} adet tire bulunuyor; resmi kurum ve bankalar genelde bu yapıyı kullanmaz.",
                weight=14,
                severity="medium",
            )
        )
        score += 14

    # 9. '@' karakteri ile hedef gizleme
    if "@" in raw_url:
        findings.append(
            UrlFinding(
                code="AT_SYMBOL_TRICK",
                title="URL İçinde '@' Yönlendirme Hilesi",
                detail="Tarayıcılar '@' işaretinden önceki kısmı yok sayar; bu yöntem sahte adres göstermek için kullanılır.",
                weight=35,
                severity="high",
            )
        )
        score += 35

    # 10. Şüpheli yol / sorgu anahtar kelimeleri
    lower_path = path_and_query.lower()
    matched_tokens = [tok for tok in SUSPICIOUS_PATH_TOKENS if tok in lower_path]
    if matched_tokens:
        weight = min(18, 8 + len(matched_tokens) * 4)
        findings.append(
            UrlFinding(
                code="SUSPICIOUS_PATH",
                title="Hassas İşlem İçeren Bağlantı Yolu",
                detail=f"Bağlantı yolunda hassas/doğrulama ifadeleri tespit edildi: {', '.join(matched_tokens[:4])}.",
                weight=weight,
                severity="medium" if weight >= 12 else "low",
            )
        )
        score += weight

    # 11. Şifresiz HTTP kontrolü
    if raw_url.lower().startswith("http://"):
        findings.append(
            UrlFinding(
                code="NO_HTTPS",
                title="HTTPS Şifrelemesi Yok",
                detail="Bağlantı güvenli HTTPS yerine şifresiz HTTP protokolünü kullanıyor.",
                weight=10,
                severity="low",
            )
        )
        score += 10

    return UrlAnalysisResult(
        url=raw_url,
        normalized_url=normalized,
        hostname=hostname,
        score=min(100, score),
        is_official_tr_brand=False,
        matched_brand=matched_brand,
        findings=findings,
    )
