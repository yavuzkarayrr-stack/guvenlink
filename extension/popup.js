let lastReportPayload = "";

function renderPopup(report) {
  const scoreEl = document.getElementById("scoreVal");
  scoreEl.textContent = report.risk_score;
  scoreEl.className = "score " + report.risk_code;
  document.getElementById("riskTitle").textContent = report.risk_level;
  document.getElementById("riskSummary").textContent = report.summary;

  const reportBtn = document.getElementById("usomReportBtn");
  if (report.risk_score >= 30) {
    const firstUrl = (report.url_results && report.url_results[0] && report.url_results[0].url) || "";
    lastReportPayload =
      `GüvenLink Oltalama İhbarı\n` +
      (firstUrl ? `Şüpheli URL: ${firstUrl}\n` : "") +
      `Risk Skoru: ${report.risk_score}/100 (${report.risk_level})\n` +
      `Özet: ${report.summary}`;
    reportBtn.style.display = "block";
    reportBtn.textContent = "USOM'a İhbar Et (Adresi Kopyala & Aç)";
  } else {
    reportBtn.style.display = "none";
  }

  const box = document.getElementById("findings");
  box.innerHTML = "";
  const items = [];
  for (const u of report.url_results) {
    for (const f of u.findings) items.push(f);
  }
  for (const f of report.nlp_findings) items.push(f);

  if (!items.length) {
    box.innerHTML = `<div class="finding info"><strong>Temiz:</strong> Belirgin bir oltalama göstergesi tespit edilmedi.</div>`;
    return;
  }
  for (const f of items.slice(0, 4)) {
    const div = document.createElement("div");
    div.className = "finding " + f.severity;
    div.innerHTML = `<strong>${f.title}</strong><div style="color:#94a3b8; margin-top:2px;">${f.detail}</div>`;
    box.appendChild(div);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof chrome !== "undefined" && chrome.tabs) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs && tabs[0] && tabs[0].url ? tabs[0].url : "";
      document.getElementById("currentUrl").textContent = url || "URL okunamadı";
      if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
        renderPopup(GuvenLinkEngine.analyzeSubmission({ url }));
      } else {
        document.getElementById("riskTitle").textContent = "Sistem Sayfası";
        document.getElementById("riskSummary").textContent = "Yalnızca http/https web sayfaları analiz edilir.";
      }
    });
  }

  document.getElementById("checkSmsBtn").addEventListener("click", () => {
    const txt = document.getElementById("smsInput").value.trim();
    if (!txt) return;
    renderPopup(GuvenLinkEngine.analyzeSubmission({ text: txt }));
  });

  document.getElementById("usomReportBtn").addEventListener("click", () => {
    if (navigator.clipboard && navigator.clipboard.writeText && lastReportPayload) {
      navigator.clipboard.writeText(lastReportPayload).catch(() => {});
    }
    const btn = document.getElementById("usomReportBtn");
    btn.textContent = "Bilgiler Kopyalandı → İhbar Formu Açılıyor...";
    window.open("https://siberguvenlik.gov.tr/ihbar", "_blank", "noopener,noreferrer");
  });
});
