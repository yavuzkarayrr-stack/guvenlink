"""
GüvenLink - Otomatik Birim Testleri ve 40 Örneklik Benchmark Scripti
Çalıştırmak için:
    cd backend
    pytest -v
    python -m tests.test_engine
"""

from __future__ import annotations

import json
from pathlib import Path

from app.engine import analyze_submission
from app.kvkk_masker import mask_sensitive_data
from app.threat_intel import UsomFeedClient


def test_usom_feed_matching(tmp_path):
    cache = tmp_path / "usom_test.txt"
    cache.write_text("sahte-edevlet-ornek.xyz\nhttps://dolandirici-kargo.top/odeme\n", encoding="utf-8")
    client = UsomFeedClient(cache_path=cache, ttl_seconds=3600)
    assert client.is_listed("sahte-edevlet-ornek.xyz") is True
    assert client.is_listed("giris.dolandirici-kargo.top") is True
    assert client.is_listed("turkiye.gov.tr") is False


def test_kvkk_masking():
    sample = (
        "TC: 10000000146, Tel: 0532 123 45 67, "
        "IBAN: TR330006100519786457841326, E-posta: test@ornek.com"
    )
    res = mask_sensitive_data(sample)
    assert "[TCKN_1]" in res.masked_text
    assert "[TELEFON_1]" in res.masked_text
    assert "[IBAN_1]" in res.masked_text
    assert "[EPOSTA_1]" in res.masked_text
    assert res.total_masked == 4
    assert "10000000146" not in res.masked_text


def test_official_tr_domain_low_risk():
    report = analyze_submission(
        url="https://giris.turkiye.gov.tr",
        text="e-Devlet Kapısı üzerinden belgenizi görüntüleyebilirsiniz.",
    )
    assert report.risk_code == "LOW"
    assert report.risk_score < 30


def test_phishing_hgs_high_risk():
    report = analyze_submission(
        text="Ödenmemiş HGS borcunuz için yarın icra takibi başlatılacak, hemen ödeyin: https://edevlet-hgs-odeme.xyz/giris"
    )
    assert report.risk_code == "HIGH"
    assert report.risk_score >= 60


def run_benchmark() -> dict:
    dataset_path = Path(__file__).parent / "dataset.json"
    cases = json.loads(dataset_path.read_text(encoding="utf-8"))

    tp = tn = fp = fn = 0
    total_ms = 0.0

    for c in cases:
        report = analyze_submission(text=c.get("text"), url=c.get("url"))
        total_ms += report.processing_ms
        pred = "PHISHING" if report.risk_score >= 30 else "SAFE"
        if c["label"] == "PHISHING" and pred == "PHISHING":
            tp += 1
        elif c["label"] == "SAFE" and pred == "SAFE":
            tn += 1
        elif c["label"] == "SAFE" and pred == "PHISHING":
            fp += 1
        else:
            fn += 1

    total = len(cases)
    accuracy = (tp + tn) / total * 100
    precision = (tp / (tp + fp) * 100) if (tp + fp) else 0.0
    recall = (tp / (tp + fn) * 100) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    fpr = (fp / (fp + tn) * 100) if (fp + tn) else 0.0

    return {
        "total": total,
        "tp": tp,
        "tn": tn,
        "fp": fp,
        "fn": fn,
        "accuracy": round(accuracy, 2),
        "precision": round(precision, 2),
        "recall": round(recall, 2),
        "f1": round(f1, 2),
        "fpr": round(fpr, 2),
        "avg_ms": round(total_ms / total, 3),
    }


def test_benchmark_quality_gate():
    metrics = run_benchmark()
    assert metrics["accuracy"] >= 90.0
    assert metrics["fpr"] <= 10.0


if __name__ == "__main__":
    test_kvkk_masking()
    test_official_tr_domain_low_risk()
    test_phishing_hgs_high_risk()
    stats = run_benchmark()
    print("=== GüvenLink Benchmark Sonuçları ===")
    for k, v in stats.items():
        print(f"{k}: {v}")
