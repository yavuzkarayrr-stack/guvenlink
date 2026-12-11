/**
 * GüvenLink Frontend Uygulama Mantığı
 * FastAPI sunucusu açıksa API'ye bağlanır; değilse yerel JS motorunu kullanır.
 */

const SAMPLES = {
  hgs: {
    url: "",
    text: "Sayın 10000000146 TCKN sahibi, 0532 123 45 67 hattınıza ait ödenmemiş HGS geçiş ihlali borcunuz nedeniyle yarın icra takibi başlatılacaktır! Son gün bugün, hemen ödeme yapın: https://edevlet-hgs-odeme.xyz/borc-sorgula",
  },
  banka: {
    url: "http://z1raatbank-guvenlik.top/kart-dogrula",
    text: "Ziraat Bankası hesabınız güvenlik nedeniyle geçici olarak askıya alınacaktır. Kart bilgilerinizi ve şifrenizi güncellemek için 24 saat içinde giriş yapın. İletişim: musteri@ornek.com",
  },
  kargo: {
    url: "",
    text: "PTT Kargo gönderiniz adresiniz eksik olduğu için teslim edilemedi ve dağıtım merkezinde bekliyor. Yeniden gönderim için hemen tıklayınız: https://bit.ly/ptt-adres-onay",
  },
  guvenli: {
    url: "https://giris.turkiye.gov.tr",
    text: "e-Devlet Kapısı üzerinden talep ettiğiniz yerleşim yeri belgeniz hazırdır. Resmi uygulamadan veya turkiye.gov.tr adresinden görüntüleyebilirsiniz.",
  },
};

const BENCHMARK_CASES = [
  // 20 Oltalama (Phishing)
  { name: "Sahte e-Devlet HGS icra SMS", label: "PHISHING", text: "Ödenmemiş HGS borcunuz için yarın icra takibi başlatılacak, hemen ödeyin: https://edevlet-hgs-odeme.xyz/giris" },
  { name: "Ziraat typosquatting", label: "PHISHING", url: "https://z1raatbank-giris.top/login", text: "Ziraat hesabınız askıya alınacak, şifrenizi güncelleyin." },
  { name: "PTT Kargo eksik adres + bit.ly", label: "PHISHING", text: "PTT Kargo gönderiniz adresiniz eksik olduğu için teslim edilemedi. Hemen tıklayınız: https://bit.ly/ptt-teslimat" },
  { name: "UYAP sahte dava SMS", label: "PHISHING", text: "UYAP uzlaşma dosyanız son gün! Hakkınızda dava açılmadan ödeme emri incelemek için: http://uyap-dosya.site/sorgula" },
  { name: "Garanti kart bloke tuzağı", label: "PHISHING", text: "Garanti BBVA kartınız bloke edilecek. Kart bilgilerinizi doğrulamak için 24 saat içinde tıklayın: https://garanti-guvenlik.online/verify" },
  { name: "Sahte .gov.tr alt alan adı", label: "PHISHING", url: "http://turkiye.gov.tr.odeme-merkezi.xyz/iade", text: "Vergi iadesi hesabınızda, hemen talep edin." },
  { name: "IP adresi ile banka girişi", label: "PHISHING", url: "http://185.220.101.4/akbank/login", text: "Akbank mobil bankacılık güvenlik doğrulaması acil!" },
  { name: "Punycode homograph saldırısı", label: "PHISHING", url: "https://xn--trkiye-3ya.com/giris", text: "e-Devlet kimlik doğrulama zorunlu." },
  { name: "Yurtiçi Kargo gümrük ücreti", label: "PHISHING", text: "Yurtiçi Kargo paketiniz için gümrük ücreti ödenmedi. Linke tıkla: https://yurtici-teslimat.click/odeme" },
  { name: "Papara sahte ödül/bonus", label: "PHISHING", text: "Papara hediye çeki kazandınız! Puanlarınız silinecek, hemen tıklayın: https://papara-odul.vip/kampanya" },
  { name: "İş Bankası aidat iadesi", label: "PHISHING", text: "İş Bankası kart aidatı para iadesi için son saat! Buradan giriş yapın: https://isbank-iade.icu/kart" },
  { name: "Halkbank faizsiz kredi tuzağı", label: "PHISHING", text: "Halkbank faizsiz kredi tutar hesabınızda, vakit kaybetmeden onay kodu girin: https://halkbank-destek.shop/onay" },
  { name: "Trendyol çekiliş oltalama", label: "PHISHING", text: "Trendyol çekiliş sonucu 5000 TL hediye çeki kazandınız! Hemen tıklayınız: https://trendyol-hediye.buzz/al" },
  { name: "Sahibinden sahte Param Güvende", label: "PHISHING", url: "https://sahibinden-guvende-odeme.site/kart", text: "Ödemeniz bekliyor, kart bilgilerinizi girerek onaylayın." },
  { name: "GİB vergi borcu tehdidi", label: "PHISHING", text: "GİB vergi borcu nedeniyle adli işlem başlatılacak. Derhal sorgulamak için: https://gib-vergi-sorgu.pro/borc" },
  { name: "Yapı Kredi şifre yenileme", label: "PHISHING", url: "http://yapikredi-dogrulama.cfd/sifre", text: "Hesabınız kısıtlanacak, şifrenizi güncelleyin." },
  { name: "URL içinde @ yönlendirme hilesi", label: "PHISHING", url: "https://turkiye.gov.tr@sahte-site.xyz/login", text: "Resmi giriş ekranına ilerleyin." },
  { name: "Enpara typosquatting", label: "PHISHING", url: "https://enparaa.com/giris", text: "Enpara hesabınızı doğrulayın, aksi halde kapatılacak." },
  { name: "Avukatlık bürosu icra korkutması", label: "PHISHING", text: "Avukatlık bürosu son uyarı! İcra dosyası ve haciz işlemi durdurmak için 12 saat içinde ödeme yapın: https://hukuk-odeme.online/icra" },
  { name: "SGK sosyal yardım tuzağı", label: "PHISHING", text: "SGK sosyal yardım destek ödemesi hakkınız onaylandı! IBAN güncelle için tıklayın: https://sgk-destek-basvuru.top/iban" },

  // 20 Güvenli (Benign)
  { name: "Resmi e-Devlet girişi", label: "SAFE", url: "https://giris.turkiye.gov.tr", text: "e-Devlet Kapısı belge sorgulama ekranı." },
  { name: "Resmi Ziraat Bankası", label: "SAFE", url: "https://www.ziraatbank.com.tr", text: "Ziraat Bankası resmi web sitesi." },
  { name: "Resmi GİB Dijital Vergi", label: "SAFE", url: "https://dijital.gib.gov.tr", text: "Gelir İdaresi Başkanlığı resmi portalı." },
  { name: "Resmi PTT Gönderi Takip", label: "SAFE", url: "https://gonderitakip.ptt.gov.tr", text: "Gönderinizi resmi PTT takip ekranından sorgulayabilirsiniz." },
  { name: "Resmi İş Bankası", label: "SAFE", url: "https://www.isbank.com.tr", text: "Aylık hesap özetiniz internet şubemizde hazır." },
  { name: "Resmi Trendyol siparişi", label: "SAFE", url: "https://www.trendyol.com/hesabim/siparislerim", text: "Siparişiniz kargoya verildi, uygulamadan takip edebilirsiniz." },
  { name: "Resmi THY uçuş bildirimi", label: "SAFE", url: "https://www.turkishairlines.com", text: "TK1923 sefer sayılı uçuşunuz için online check-in açıldı." },
  { name: "Resmi Garanti BBVA", label: "SAFE", url: "https://www.garantibbva.com.tr", text: "Kredi kartı ekstreniz oluşturuldu." },
  { name: "Resmi Aras Kargo", label: "SAFE", url: "https://www.araskargo.com.tr", text: "Kargonuz dağıtıma çıkarılmıştır, gün içinde teslim edilecektir." },
  { name: "Resmi Hepsiburada", label: "SAFE", url: "https://www.hepsiburada.com", text: "Siparişiniz başarıyla teslim edildi." },
  { name: "Normal arkadaş mesajı", label: "SAFE", text: "Akşam saat 8 gibi kahve içelim mi? Kadıköy tarafında buluşabiliriz." },
  { name: "Toplantı hatırlatması", label: "SAFE", text: "Yarın saat 10:30'da haftalık proje değerlendirme toplantımız var, sunumları unutmayalım." },
  { name: "Üniversite ders duyurusu", label: "SAFE", url: "https://obs.itu.edu.tr", text: "Sayısal Analiz dersi vize notları öğrenci bilgi sistemine girilmiştir." },
  { name: "GitHub depo bağlantısı", label: "SAFE", url: "https://github.com/fastapi/fastapi", text: "FastAPI açık kaynak dokümantasyonunu buradan inceleyebilirsin." },
  { name: "Wikipedia bilgi bağlantısı", label: "SAFE", url: "https://tr.wikipedia.org/wiki/Oltalama", text: "Oltalama saldırıları hakkında genel bilgilendirme makalesi." },
  { name: "Resmi Papara bilgilendirme", label: "SAFE", url: "https://www.papara.com", text: "Aylık harcama özetiniz Papara uygulamasında yayında." },
  { name: "Resmi UYAP Vatandaş", label: "SAFE", url: "https://vatandas.uyap.gov.tr", text: "UYAP Vatandaş Portalı üzerinden dosya durumunuzu görebilirsiniz." },
  { name: "Resmi Sahibinden", label: "SAFE", url: "https://www.sahibinden.com", text: "Favori ilanınızda fiyat değişikliği oldu." },
  { name: "Kütüphane kitap hatırlatması", label: "SAFE", text: "Ödünç aldığınız kitabın iade tarihi 5 gün sonra dolacaktır, iyi çalışmalar dileriz." },
  { name: "Resmi Akbank bilgilendirme", label: "SAFE", url: "https://www.akbank.com", text: "Otomatik fatura ödeme talimatınız başarıyla gerçekleşti." },
];

let useRemoteApi = false;
let lastWebReport = null;

async function detectApi() {
  try {
    if (window.location.protocol === "file:") return;
    const res = await fetch("/api/v1/health", { signal: AbortSignal.timeout(1200) });
    if (res.ok) {
      useRemoteApi = true;
      document.getElementById("modeBadge").textContent = "Çalışma Modu: FastAPI Sunucu";
    }
  } catch {
    useRemoteApi = false;
  }
}

async function runAnalysis(payload) {
  if (useRemoteApi) {
    const res = await fetch("/api/v1/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  }
  return GuvenLinkEngine.analyzeSubmission(payload);
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderReport(report) {
  document.getElementById("resultSection").classList.remove("hidden");

  const scoreEl = document.getElementById("scoreNum");
  scoreEl.textContent = report.risk_score;
  scoreEl.className = "score-num " + report.risk_code;

  document.getElementById("riskLevel").textContent = report.risk_level;
  document.getElementById("scoreMeta").textContent =
    `Güven: %${Math.round(report.confidence * 100)} | Süre: ${report.processing_ms} ms`;
  document.getElementById("summaryText").textContent = report.summary;

  document.getElementById("barUrl").style.width = report.layer_scores.url_layer + "%";
  document.getElementById("valUrl").textContent = report.layer_scores.url_layer;
  document.getElementById("barNlp").style.width = report.layer_scores.nlp_layer + "%";
  document.getElementById("valNlp").textContent = report.layer_scores.nlp_layer;

  // KVKK
  const kvkk = report.kvkk_masking;
  const kvkkCard = document.getElementById("kvkkCard");
  if (kvkk.masked_text) {
    kvkkCard.classList.remove("hidden");
    const countText = kvkk.total_masked > 0
      ? `<strong>${kvkk.total_masked} adet kişisel veri</strong> analizden önce maskelendi (${Object.entries(kvkk.counts).map(([k, v]) => `${k}: ${v}`).join(", ")}).`
      : "Metinde hassas kişisel veri (TCKN, IBAN, kart, telefon, e-posta) tespit edilmedi. Veri saklanmadı.";
    document.getElementById("kvkkBox").innerHTML =
      `<div>${countText}</div><div style="margin-top:8px;"><code>${escapeHtml(kvkk.masked_text)}</code></div>`;
  } else {
    kvkkCard.classList.add("hidden");
  }

  // Bulgular
  const list = document.getElementById("findingsList");
  list.innerHTML = "";
  const allFindings = [];
  for (const u of report.url_results) {
    for (const f of u.findings) {
      allFindings.push({ ...f, source: `URL (${u.hostname || u.url})` });
    }
  }
  for (const f of report.nlp_findings) {
    allFindings.push({ ...f, source: "Türkçe NLP" });
  }

  if (!allFindings.length) {
    list.innerHTML = `<div class="finding info"><div class="finding-head"><span>Riskli Gösterge Bulunmadı</span></div><p>URL veya metin katmanında şüpheli bir kalıp tespit edilmedi.</p></div>`;
  } else {
    for (const f of allFindings) {
      const terms = f.matched_terms && f.matched_terms.length
        ? `<p style="margin-top:4px; color:#cbd5e1;">Eşleşen ifadeler: <em>${escapeHtml(f.matched_terms.join(", "))}</em></p>`
        : "";
      list.innerHTML += `
        <div class="finding ${f.severity}">
          <div class="finding-head">
            <span>${escapeHtml(f.title)}</span>
            <span style="color:var(--muted); font-size:0.8rem;">${escapeHtml(f.source)} (+${f.weight})</span>
          </div>
          <p>${escapeHtml(f.detail)}</p>
          ${terms}
        </div>`;
    }
  }

  // Aksiyonlar
  const actList = document.getElementById("actionsList");
  actList.innerHTML = report.recommended_actions.map((a) => `<li>${escapeHtml(a)}</li>`).join("");

  // USOM İhbar Kutusu (Risk >= 30 ise göster)
  lastWebReport = report;
  const reportBox = document.getElementById("reportBox");
  const reportStatus = document.getElementById("reportStatus");
  if (report.risk_score >= 30) {
    reportBox.classList.remove("hidden");
    reportStatus.textContent = "Zararlı URL ve KVKK-maskeli özet panoya kopyalanır, resmi USOM ihbar ekranı açılır.";
  } else {
    reportBox.classList.add("hidden");
  }
}

function runBenchmark() {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  let totalMs = 0;
  const tbody = document.getElementById("benchTableBody");
  tbody.innerHTML = "";

  BENCHMARK_CASES.forEach((c, idx) => {
    const res = GuvenLinkEngine.analyzeSubmission({ text: c.text || "", url: c.url || "" });
    totalMs += res.processing_ms;
    const pred = res.risk_score >= 30 ? "PHISHING" : "SAFE";
    const ok = pred === c.label;
    if (c.label === "PHISHING" && pred === "PHISHING") tp++;
    else if (c.label === "SAFE" && pred === "SAFE") tn++;
    else if (c.label === "SAFE" && pred === "PHISHING") fp++;
    else fn++;

    tbody.innerHTML += `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(c.name)}</td>
        <td>${c.label === "PHISHING" ? "Oltalama" : "Güvenli"}</td>
        <td>${pred === "PHISHING" ? "Oltalama / Şüpheli" : "Güvenli"}</td>
        <td><strong>${res.risk_score}</strong></td>
        <td><span class="pill ${ok ? "ok" : "err"}">${ok ? "Doğru" : "Hatalı"}</span></td>
      </tr>`;
  });

  const total = BENCHMARK_CASES.length;
  const acc = ((tp + tn) / total) * 100;
  const prec = tp + fp ? (tp / (tp + fp)) * 100 : 0;
  const rec = tp + fn ? (tp / (tp + fn)) * 100 : 0;
  const f1 = prec + rec ? (2 * prec * rec) / (prec + rec) : 0;
  const fpr = fp + tn ? (fp / (fp + tn)) * 100 : 0;
  const avgMs = totalMs / total;

  document.getElementById("metricsGrid").innerHTML = `
    <div class="metric-card"><div class="metric-val">%${acc.toFixed(1)}</div><div class="metric-lbl">Doğruluk (Accuracy)</div></div>
    <div class="metric-card"><div class="metric-val">%${prec.toFixed(1)}</div><div class="metric-lbl">Kesinlik (Precision)</div></div>
    <div class="metric-card"><div class="metric-val">%${rec.toFixed(1)}</div><div class="metric-lbl">Duyarlılık (Recall)</div></div>
    <div class="metric-card"><div class="metric-val">%${f1.toFixed(1)}</div><div class="metric-lbl">F1-Skoru</div></div>
    <div class="metric-card"><div class="metric-val">%${fpr.toFixed(1)}</div><div class="metric-lbl">Yanlış Alarm (FPR)</div></div>
    <div class="metric-card"><div class="metric-val">${avgMs.toFixed(2)} ms</div><div class="metric-lbl">Ort. Analiz Süresi</div></div>
  `;
  document.getElementById("benchResults").classList.remove("hidden");
}

// Event bindings
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.tab;
    document.getElementById("tab-analyze").classList.toggle("hidden", target !== "analyze");
    document.getElementById("tab-benchmark").classList.toggle("hidden", target !== "benchmark");
  });
});

document.querySelectorAll(".sample-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const s = SAMPLES[btn.dataset.sample];
    document.getElementById("urlInput").value = s.url;
    document.getElementById("textInput").value = s.text;
  });
});

document.getElementById("analyzeBtn").addEventListener("click", async () => {
  const url = document.getElementById("urlInput").value.trim();
  const text = document.getElementById("textInput").value.trim();
  const enable_live_checks = Boolean(document.getElementById("liveChecksToggle")?.checked);
  if (!url && !text) {
    alert("Lütfen analiz için bir bağlantı (URL) veya metin girin.");
    return;
  }
  const report = await runAnalysis({ url, text, enable_live_checks });
  renderReport(report);
});

document.getElementById("clearBtn").addEventListener("click", () => {
  document.getElementById("urlInput").value = "";
  document.getElementById("textInput").value = "";
  document.getElementById("resultSection").classList.add("hidden");
});

document.getElementById("runBenchBtn").addEventListener("click", runBenchmark);

document.getElementById("webUsomBtn").addEventListener("click", () => {
  if (!lastWebReport) return;
  const urls = (lastWebReport.url_results || []).map((u) => u.url).join(", ");
  const payload =
    `GüvenLink Oltalama İhbarı\n` +
    (urls ? `Şüpheli URL: ${urls}\n` : "") +
    `Risk Skoru: ${lastWebReport.risk_score}/100 (${lastWebReport.risk_level})\n` +
    `KVKK-Maskeli Özet: ${lastWebReport.summary}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(payload).catch(() => {});
  }
  document.getElementById("reportStatus").textContent =
    "İhbar bilgileri panoya kopyalandı — Siber Güvenlik Başkanlığı (USOM) ihbar formu yeni sekmede açıldı.";
  window.open("https://siberguvenlik.gov.tr/ihbar", "_blank", "noopener,noreferrer");
});

detectApi();
