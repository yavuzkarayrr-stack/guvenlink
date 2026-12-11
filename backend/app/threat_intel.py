"""
GüvenLink - Canlı Tehdit İstihbaratı Modülü (USOM + RDAP Domain Yaşı + SSL/TLS)
Standart Python kütüphaneleri ile harici bağımlılık gerektirmeden çalışır.
Ağ erişimi olmayan ortamlarda hata fırlatmak yerine zarif biçimde 'offline' döner.
"""

from __future__ import annotations

import json
import socket
import ssl
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Set
from urllib.error import URLError
from urllib.request import Request, urlopen

from .url_analyzer import UrlFinding, _get_registrable_domain

USOM_LIST_URL = "https://www.usom.gov.tr/url-list.txt"
RDAP_ENDPOINT = "https://rdap.org/domain/{domain}"
CACHE_FILE = Path(__file__).resolve().parent / ".usom_cache.txt"
CACHE_TTL_SECONDS = 6 * 3600  # 6 saat


@dataclass
class ThreatIntelResult:
    hostname: str
    registrable_domain: str
    usom_listed: Optional[bool] = None
    usom_status: str = "not_checked"  # "ok", "offline", "not_checked"
    domain_age_days: Optional[int] = None
    registration_date: Optional[str] = None
    ssl_valid: Optional[bool] = None
    ssl_issuer: Optional[str] = None
    score_delta: int = 0
    findings: List[UrlFinding] = field(default_factory=list)


class UsomFeedClient:
    """USOM resmi zararlı alan adı listesini bellek + dosya önbelleği ile yönetir."""

    def __init__(self, cache_path: Path = CACHE_FILE, ttl_seconds: int = CACHE_TTL_SECONDS):
        self.cache_path = cache_path
        self.ttl_seconds = ttl_seconds
        self._domains: Set[str] = set()
        self._loaded_at: float = 0.0

    def _parse_lines(self, content: str) -> Set[str]:
        items: Set[str] = set()
        for raw in content.splitlines():
            line = raw.strip().lower()
            if not line or line.startswith("#"):
                continue
            # Sadece host kısmını ayıkla
            line = line.replace("https://", "").replace("http://", "").split("/")[0].split(":")[0]
            if line:
                items.add(line)
        return items

    def sync(self, force: bool = False, timeout: float = 5.0) -> Dict[str, object]:
        now = time.time()
        if not force and self._domains and (now - self._loaded_at) < self.ttl_seconds:
            return {"status": "cached", "count": len(self._domains)}

        # Önce güncel disk önbelleğini dene
        if not force and self.cache_path.exists():
            age = now - self.cache_path.stat().st_mtime
            if age < self.ttl_seconds:
                self._domains = self._parse_lines(self.cache_path.read_text(encoding="utf-8", errors="ignore"))
                self._loaded_at = now
                return {"status": "disk_cache", "count": len(self._domains)}

        # Resmi USOM listesinden çek
        try:
            req = Request(USOM_LIST_URL, headers={"User-Agent": "GuvenLink-MVP/1.2"})
            with urlopen(req, timeout=timeout) as resp:
                data = resp.read().decode("utf-8", errors="ignore")
            self._domains = self._parse_lines(data)
            self._loaded_at = now
            try:
                self.cache_path.write_text(data, encoding="utf-8")
            except OSError:
                pass
            return {"status": "synced", "count": len(self._domains)}
        except Exception as exc:
            # Diskte eski önbellek varsa yedek olarak kullan
            if self.cache_path.exists() and not self._domains:
                self._domains = self._parse_lines(self.cache_path.read_text(encoding="utf-8", errors="ignore"))
                self._loaded_at = now
                return {"status": "stale_cache", "count": len(self._domains), "warning": str(exc)}
            return {"status": "offline", "count": len(self._domains), "error": str(exc)}

    def is_listed(self, hostname: str) -> Optional[bool]:
        if not self._domains:
            res = self.sync(force=False)
            if res.get("status") == "offline" and not self._domains:
                return None
        host = hostname.lower().strip(".")
        registrable = _get_registrable_domain(host)
        return host in self._domains or registrable in self._domains


usom_client = UsomFeedClient()


def _parse_iso_datetime(val: str) -> Optional[datetime]:
    try:
        cleaned = val.strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return None


def check_domain_age_rdap(registrable_domain: str, timeout: float = 4.0) -> tuple[Optional[int], Optional[str]]:
    """RDAP protokolü üzerinden alan adının kayıt tarihini ve gün cinsinden yaşını döndürür."""
    if not registrable_domain or "." not in registrable_domain:
        return None, None
    try:
        url = RDAP_ENDPOINT.format(domain=registrable_domain)
        req = Request(url, headers={"User-Agent": "GuvenLink-MVP/1.2", "Accept": "application/rdap+json"})
        with urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
        for ev in payload.get("events", []):
            action = str(ev.get("eventAction", "")).lower()
            if action in ("registration", "registered"):
                dt = _parse_iso_datetime(str(ev.get("eventDate", "")))
                if dt:
                    age_days = max(0, (datetime.now(timezone.utc) - dt).days)
                    return age_days, dt.date().isoformat()
    except (URLError, TimeoutError, ValueError, OSError):
        pass
    return None, None


def check_ssl_certificate(hostname: str, timeout: float = 3.5) -> tuple[Optional[bool], Optional[str]]:
    """443 portunda geçerli TLS/SSL sertifikası olup olmadığını kontrol eder."""
    if not hostname:
        return None, None
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((hostname, 443), timeout=timeout) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                issuer_parts = dict(x[0] for x in cert.get("issuer", [])) if cert else {}
                issuer = issuer_parts.get("organizationName") or issuer_parts.get("commonName")
                return True, issuer
    except ssl.SSLCertVerificationError:
        return False, "Doğrulanamayan / Geçersiz Sertifika"
    except (socket.timeout, OSError):
        return None, None


def run_live_threat_intel(hostname: str) -> ThreatIntelResult:
    """USOM + RDAP Domain Yaşı + SSL kontrollerini tek sonuçta birleştirir."""
    registrable = _get_registrable_domain(hostname)
    res = ThreatIntelResult(hostname=hostname, registrable_domain=registrable)

    # 1. USOM Resmi Kara Liste Kontrolü
    listed = usom_client.is_listed(hostname)
    if listed is None:
        res.usom_status = "offline"
    else:
        res.usom_status = "ok"
        res.usom_listed = listed
        if listed:
            res.score_delta += 95
            res.findings.append(
                UrlFinding(
                    code="USOM_BLACKLISTED",
                    title="USOM Resmi Zararlı Listesinde Tespit Edildi",
                    detail=(
                        f"'{hostname}' alan adı Ulusal Siber Olaylara Müdahale Merkezi (USOM) "
                        "resmi zararlı bağlantılar listesinde yer almaktadır."
                    ),
                    weight=95,
                    severity="high",
                )
            )

    # 2. RDAP Domain Yaşı Kontrolü
    age_days, reg_date = check_domain_age_rdap(registrable)
    res.domain_age_days = age_days
    res.registration_date = reg_date
    if age_days is not None:
        if age_days <= 30:
            res.score_delta += 32
            res.findings.append(
                UrlFinding(
                    code="NEW_DOMAIN_CRITICAL",
                    title=f"Çok Yeni Kayıtlı Alan Adı ({age_days} Günlük)",
                    detail=(
                        f"'{registrable}' alan adı yalnızca {age_days} gün önce ({reg_date}) "
                        "kaydedilmiş; yeni açılan alan adları oltalama saldırılarında sıkça kullanılır."
                    ),
                    weight=32,
                    severity="high",
                )
            )
        elif age_days <= 90:
            res.score_delta += 16
            res.findings.append(
                UrlFinding(
                    code="NEW_DOMAIN_MEDIUM",
                    title=f"Yeni Kayıtlı Alan Adı ({age_days} Günlük)",
                    detail=f"'{registrable}' alan adı {age_days} gün önce ({reg_date}) kaydedilmiştir.",
                    weight=16,
                    severity="medium",
                )
            )

    # 3. SSL/TLS Sertifika Kontrolü
    ssl_ok, issuer = check_ssl_certificate(hostname)
    res.ssl_valid = ssl_ok
    res.ssl_issuer = issuer
    if ssl_ok is False:
        res.score_delta += 25
        res.findings.append(
            UrlFinding(
                code="INVALID_SSL",
                title="Geçersiz veya Doğrulanamayan SSL Sertifikası",
                detail=f"'{hostname}' sunucusunun SSL/TLS sertifikası doğrulanamadı.",
                weight=25,
                severity="high",
            )
        )

    return res
