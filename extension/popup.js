function renderPopup(report) {
  const scoreEl = document.getElementById("scoreVal");
  scoreEl.textContent = report.risk_score;
  scoreEl.className = "score " + report.risk_code;
  document.getElementById("riskTitle").textContent = report.risk_level;
  document.getElementById("riskSummary").textContent = report.summary;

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
});
