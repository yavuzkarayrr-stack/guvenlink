/**
 * GüvenLink - Otomatik Sayfa Koruma (Content Script)
 * Risk skoru 30 altındaysa sessiz kalır (normal sitelerde görünmez).
 * 30-59 arası: Turuncu "Şüpheli" bandı
 * 60-100 arası: Kırmızı "Yüksek Risk (Oltalama)" bandı
 * Sunum/Demo Modu: Herhangi bir sayfanın sonuna ?guvenlink_demo=high veya ?guvenlink_demo=medium ekleyin.
 */

(() => {
  if (window.top !== window.self) return;
  if (document.getElementById("guvenlink-auto-banner-host")) return;
  if (typeof GuvenLinkEngine === "undefined") return;

  const currentUrl = window.location.href;
  if (!/^https?:\/\//i.test(currentUrl)) return;

  const demoParam = new URLSearchParams(window.location.search).get("guvenlink_demo");
  const targetUrlForAnalysis =
    demoParam === "high"
      ? "http://edevlet-hgs-odeme.xyz/giris"
      : demoParam === "medium"
        ? "https://bit.ly/ptt-teslimat"
        : currentUrl;

  const report = GuvenLinkEngine.analyzeSubmission({ url: targetUrlForAnalysis });
  const urlInfo = report.url_results && report.url_results[0];

  let finalScore = report.risk_score;
  const extraReasons = [];

  if (urlInfo && !urlInfo.is_official_tr_brand && finalScore >= 20) {
    const hasPasswordField = Boolean(document.querySelector('input[type="password"]'));
    const hasCardField = Boolean(
      document.querySelector(
        'input[autocomplete="cc-number"], input[name*="card" i], input[name*="kart" i], input[name*="cvv" i]'
      )
    );
    if (hasPasswordField || hasCardField) {
      finalScore = Math.min(100, finalScore + 18);
      extraReasons.push(
        hasCardField
          ? "Şüpheli alan adında kart bilgisi giriş formu tespit edildi."
          : "Şüpheli alan adında şifre giriş formu tespit edildi."
      );
    }
  }

  if (finalScore < 30) return;

  const isHigh = finalScore >= 60;
  const topFinding =
    (urlInfo && urlInfo.findings && urlInfo.findings[0] && urlInfo.findings[0].title) ||
    extraReasons[0] ||
    "Şüpheli alan adı göstergesi tespit edildi.";

  const detailText =
    extraReasons[0] ||
    (urlInfo && urlInfo.findings && urlInfo.findings[0] && urlInfo.findings[0].detail) ||
    report.summary;

  const host = document.createElement("div");
  host.id = "guvenlink-auto-banner-host";
  host.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:2147483647;all:initial;";

  const shadow = host.attachShadow({ mode: "open" });
  const bg = isHigh
    ? "linear-gradient(90deg, #991b1b, #dc2626)"
    : "linear-gradient(90deg, #92400e, #d97706)";
  const badgeText = isHigh ? "YÜKSEK RİSK — OLTALAMA ŞÜPHESİ" : "ŞÜPHELİ SİTE — DİKKATLİ OLUN";

  shadow.innerHTML = `
    <style>
      .gl-bar {
        position: fixed;
        top: 0; left: 0; right: 0;
        z-index: 2147483647;
        background: ${bg};
        color: #ffffff;
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
        font-size: 13px;
        line-height: 1.4;
        padding: 11px 18px;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .gl-left {
        display: flex;
        align-items: center;
        gap: 12px;
        max-width: 78%;
      }
      .gl-score {
        background: rgba(0, 0, 0, 0.32);
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 8px;
        padding: 4px 10px;
        font-weight: 800;
        font-size: 15px;
        white-space: nowrap;
      }
      .gl-title {
        font-weight: 800;
        letter-spacing: 0.02em;
        font-size: 13px;
      }
      .gl-detail {
        font-size: 12px;
        opacity: 0.94;
      }
      .gl-actions {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .gl-btn {
        border: none;
        border-radius: 7px;
        padding: 6px 12px;
        font-weight: 700;
        font-size: 12px;
        cursor: pointer;
        font-family: inherit;
      }
      .gl-back {
        background: #ffffff;
        color: #111827;
      }
      .gl-report {
        background: #fef08a;
        color: #111827;
      }
      .gl-close {
        background: rgba(0, 0, 0, 0.25);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.3);
      }
    </style>
    <div class="gl-bar" role="alert">
      <div class="gl-left">
        <div class="gl-score">GüvenLink ${finalScore}/100</div>
        <div>
          <div class="gl-title">${badgeText}: ${topFinding}</div>
          <div class="gl-detail">${detailText}</div>
        </div>
      </div>
      <div class="gl-actions">
        <button class="gl-btn gl-report" id="glReportBtn">USOM'a İhbar Et</button>
        <button class="gl-btn gl-back" id="glBackBtn">Geri Dön</button>
        <button class="gl-btn gl-close" id="glCloseBtn">Kapat</button>
      </div>
    </div>
  `;

  shadow.getElementById("glReportBtn").addEventListener("click", () => {
    const reportPayload = `Şüpheli URL: ${targetUrlForAnalysis}\nGüvenLink Risk Skoru: ${finalScore}/100\nBulgu: ${topFinding}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(reportPayload).catch(() => {});
    }
    const btn = shadow.getElementById("glReportBtn");
    btn.textContent = "Kopyalandı → İhbar Sayfası Açılıyor";
    window.open("https://siberguvenlik.gov.tr/ihbar", "_blank", "noopener,noreferrer");
  });

  shadow.getElementById("glCloseBtn").addEventListener("click", () => {
    host.remove();
  });

  shadow.getElementById("glBackBtn").addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "about:blank";
    }
  });

  document.documentElement.appendChild(host);
})();
