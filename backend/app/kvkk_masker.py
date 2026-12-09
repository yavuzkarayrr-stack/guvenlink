"""
GüvenLink - KVKK Uyumlu Kişisel Veri Maskeleme Modülü
Analiz öncesinde metindeki hassas kişisel verileri (TCKN, IBAN, telefon,
kredi kartı, e-posta) tespit edip tek yönlü olarak anonimleştirir.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Dict, List


@dataclass
class MaskResult:
    masked_text: str
    counts: Dict[str, int] = field(default_factory=dict)
    total_masked: int = 0


def _is_valid_tckn(value: str) -> bool:
    """11 haneli TC Kimlik Numarası algoritmik doğrulaması."""
    if len(value) != 11 or not value.isdigit() or value[0] == "0":
        return False
    digits = [int(c) for c in value]
    odd_sum = sum(digits[0:9:2])
    even_sum = sum(digits[1:8:2])
    d10 = ((odd_sum * 7) - even_sum) % 10
    d11 = sum(digits[0:10]) % 10
    return digits[9] == d10 and digits[10] == d11


def _is_valid_luhn(number: str) -> bool:
    """Kredi/banka kartı numarası Luhn kontrolü."""
    digits = [int(c) for c in number if c.isdigit()]
    if len(digits) < 13 or len(digits) > 19:
        return False
    checksum = 0
    parity = len(digits) % 2
    for idx, d in enumerate(digits):
        if idx % 2 == parity:
            d *= 2
            if d > 9:
                d -= 9
        checksum += d
    return checksum % 10 == 0


# Regex desenleri
_IBAN_RE = re.compile(r"\bTR\d{2}(?:[\s-]?\d{4}){5}[\s-]?\d{2}\b", re.IGNORECASE)
_CARD_RE = re.compile(r"\b(?:\d{4}[\s-]?){3}\d{4}\b")
_PHONE_RE = re.compile(r"(?:\+90|0)?[\s-]?\(?5\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b")
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_TCKN_RE = re.compile(r"\b[1-9]\d{10}\b")


def mask_sensitive_data(text: str) -> MaskResult:
    """
    Metindeki kişisel verileri KVKK veri minimizasyonu ilkesiyle maskeler.
    Orijinal veriler hiçbir yerde saklanmaz (stateless).
    """
    if not text:
        return MaskResult(masked_text="", counts={}, total_masked=0)

    counts: Dict[str, int] = {}
    masked = text

    def _replace_counter(label: str):
        def _repl(_match: re.Match) -> str:
            counts[label] = counts.get(label, 0) + 1
            return f"[{label}_{counts[label]}]"

        return _repl

    # 1. IBAN
    masked = _IBAN_RE.sub(_replace_counter("IBAN"), masked)

    # 2. Kredi/Banka Kartı (Luhn doğrulamalı)
    def _card_repl(match: re.Match) -> str:
        raw = match.group(0)
        if _is_valid_luhn(raw):
            counts["KART_NO"] = counts.get("KART_NO", 0) + 1
            return f"[KART_NO_{counts['KART_NO']}]"
        return raw

    masked = _CARD_RE.sub(_card_repl, masked)

    # 3. E-posta (URL içindeki domainleri bozmaz, yalnızca e-posta formatını yakalar)
    masked = _EMAIL_RE.sub(_replace_counter("EPOSTA"), masked)

    # 4. Telefon Numarası (TR GSM)
    masked = _PHONE_RE.sub(_replace_counter("TELEFON"), masked)

    # 5. TC Kimlik Numarası (Checksum doğrulamalı)
    def _tckn_repl(match: re.Match) -> str:
        raw = match.group(0)
        if _is_valid_tckn(raw):
            counts["TCKN"] = counts.get("TCKN", 0) + 1
            return f"[TCKN_{counts['TCKN']}]"
        return raw

    masked = _TCKN_RE.sub(_tckn_repl, masked)

    return MaskResult(
        masked_text=masked,
        counts=counts,
        total_masked=sum(counts.values()),
    )
