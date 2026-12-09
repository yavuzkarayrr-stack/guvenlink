/**
 * GüvenLink - Tarayıcı İçi Yerel Analiz Motoru (JS)
 * Python FastAPI çekirdek motorunun birebir karşılığıdır.
 * Sunucu olmadan %100 yerel ve KVKK uyumlu olarak çalışır.
 */

const GuvenLinkEngine = (() => {
  const TR_PROTECTED_BRANDS = {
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
  };

  const BRAND_KEYWORDS = {
    edevlet: ["e-Devlet", ["turkiye.gov.tr"]],
    turkiyegov: ["e-Devlet", ["turkiye.gov.tr"]],
    "turkiye-gov": ["e-Devlet", ["turkiye.gov.tr"]],
    uyap: ["UYAP", ["uyap.gov.tr"]],
    gib: ["GİB", ["gib.gov.tr"]],
    ptt: ["PTT", ["ptt.gov.tr"]],
    hgs: ["HGS / PTT", ["ptt.gov.tr", "kgm.gov.tr"]],
    ziraat: ["Ziraat Bankası", ["ziraatbank.com.tr"]],
    isbank: ["İş Bankası", ["isbank.com.tr"]],
    garanti: ["Garanti BBVA", ["garantibbva.com.tr"]],
    yapikredi: ["Yapı Kredi", ["yapikredi.com.tr"]],
    akbank: ["Akbank", ["akbank.com"]],
    vakifbank: ["VakıfBank", ["vakifbank.com.tr"]],
    halkbank: ["Halkbank", ["halkbank.com.tr"]],
    finansbank: ["QNB Finansbank", ["qnb.com.tr", "qnbfinansbank.com"]],
    denizbank: ["DenizBank", ["denizbank.com"]],
    enpara: ["Enpara", ["enpara.com", "qnbfinansbank.enpara.com"]],
    papara: ["Papara", ["papara.com"]],
    yurtici: ["Yurtiçi Kargo", ["yurticikargo.com"]],
    araskargo: ["Aras Kargo", ["araskargo.com.tr"]],
    mngkargo: ["MNG Kargo", ["mngkargo.com.tr"]],
    suratkargo: ["Sürat Kargo", ["suratkargo.com.tr"]],
    trendyol: ["Trendyol", ["trendyol.com"]],
    hepsiburada: ["Hepsiburada", ["hepsiburada.com"]],
    sahibinden: ["Sahibinden", ["sahibinden.com"]],
  };

  const SUSPICIOUS_TLDS = [
    ".xyz", ".top", ".click", ".gq", ".tk", ".ml", ".cf", ".ga", ".buzz",
    ".icu", ".work", ".club", ".online", ".site", ".live", ".info", ".vip",
    ".shop", ".pro", ".cfd", ".sbs", ".cc", ".ru", ".pw",
  ];

  const URL_SHORTENERS = new Set([
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "cutt.ly", "rb.gy", "shorturl.at", "rebrand.ly", "lnkd.in", "t.ly",
  ]);

  const SUSPICIOUS_PATH_TOKENS = [
    "giris", "login", "dogrula", "verify", "odeme", "payment", "kart",
    "card", "iade", "refund", "icra", "ceza", "borc", "guncelle", "update",
    "guvenlik", "security", "hesap", "account", "sifre", "password", "destek",
    "teslimat", "kargo", "adres", "onay", "kampanya", "hediye",
  ];

  const SOCIAL_ENGINEERING_PATTERNS = [
    [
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
    ],
    [
      "FEAR_LEGAL",
      "Korku, İcra ve Hukuki Tehdit Dili",
      "Hukuki yaptırım, icra veya ceza tehdidiyle panik oluşturma taktiği tespit edildi.",
      24,
      [
        "icra takibi", "icra dosyasi", "hakkinizda dava", "uzlasma dosyasi",
        "ceza davasi", "hapis cezasi", "haciz", "avukatlik burosu",
        "hukuk burosu", "adli islem", "trafik cezasi", "vergi borcu",
        "odeme emri", "yasal islem baslatilacak",
      ],
    ],
    [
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
    ],
    [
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
    ],
    [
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
    ],
    [
      "OFFICIAL_LURE",
      "Resmi Kurum veya Banka Adı Kullanımı",
      "Mesaj güven kazanmak için devlet kurumu, banka veya büyük bir platform adını kullanıyor.",
      14,
      [
        "e-devlet", "edevlet", "uyap", "gib", "sgk", "ptt", "hgs",
        "ziraat", "is bankasi", "garanti", "yapi kredi", "akbank",
        "vakifbank", "halkbank", "papara", "trendyol", "sahibinden",
      ],
    ],
    [
      "ACTION_BAIT",
      "Bağlantıya Tıklama / İşlem Yönlendirmesi",
      "Mesaj kullanıcıyı doğrudan bir bağlantıya tıklamaya veya ödeme/onay yapmaya yönlendiriyor.",
      10,
      [
        "tiklayiniz", "tiklayin", "baglantiya", "linke tikla",
        "linkten", "adresinden", "buradan", "odeme yapin",
        "sorgulamak icin", "iptal etmek icin", "incelemek icin",
      ],
    ],
  ];

  function isValidTckn(val) {
    if (!/^[1-9]\d{10}$/.test(val)) return false;
    const d = val.split("").map(Number);
    const odd = d[0] + d[2] + d[4] + d[6] + d[8];
    const even = d[1] + d[3] + d[5] + d[7];
    const d10 = ((odd * 7 - even) % 10 + 10) % 10;
    const d11 = (d.slice(0, 10).reduce((a, b) => a + b, 0)) % 10;
    return d[9] === d10 && d[10] === d11;
  }

  function isValidLuhn(num) {
    const digits = num.replace(/\D/g, "").split("").map(Number);
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    const parity = digits.length % 2;
    for (let i = 0; i < digits.length; i++) {
      let n = digits[i];
      if (i % 2 === parity) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
    }
    return sum % 10 === 0;
  }

  function maskSensitiveData(text) {
    if (!text) return { masked_text: "", counts: {}, total_masked: 0, data_retained: false };
    const counts = {};
    const inc = (label) => {
      counts[label] = (counts[label] || 0) + 1;
      return `[${label}_${counts[label]}]`;
    };
    let masked = text;
    masked = masked.replace(/\bTR\d{2}(?:[\s-]?\d{4}){5}[\s-]?\d{2}\b/gi, () => inc("IBAN"));
    masked = masked.replace(/\b(?:\d{4}[\s-]?){3}\d{4}\b/g, (m) => (isValidLuhn(m) ? inc("KART_NO") : m));
    masked = masked.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => inc("EPOSTA"));
    masked = masked.replace(/(?:\+90|0)?[\s-]?\(?5\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/g, () => inc("TELEFON"));
    masked = masked.replace(/\b[1-9]\d{10}\b/g, (m) => (isValidTckn(m) ? inc("TCKN") : m));
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { masked_text: masked, counts, total_masked: total, data_retained: false };
  }

  function trNormalize(str) {
    return str
      .replace(/İ/g, "i")
      .replace(/I/g, "ı")
      .toLowerCase()
      .replace(/ç/g, "c")
      .replace(/ğ/g, "g")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ş/g, "s")
      .replace(/ü/g, "u");
  }

  function normalizeLeet(s) {
    return s.toLowerCase().replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const curr = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr.push(Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost));
      }
      prev = curr;
    }
    return prev[b.length];
  }

  function getRegistrableDomain(hostname) {
    const parts = hostname.toLowerCase().replace(/^\.+|\.+$/g, "").split(".").filter(Boolean);
    if (parts.length <= 2) return parts.join(".");
    const twoLevel = new Set(["com.tr", "gov.tr", "edu.tr", "org.tr", "net.tr", "bel.tr", "pol.tr", "k12.tr", "av.tr"]);
    const lastTwo = parts.slice(-2).join(".");
    if (twoLevel.has(lastTwo) && parts.length >= 3) return parts.slice(-3).join(".");
    return lastTwo;
  }

  function isOfficialDomain(hostname, officialList) {
    const h = hostname.toLowerCase().replace(/\.$/, "");
    return officialList.some((off) => h === off || h.endsWith("." + off));
  }

  function extractUrls(text) {
    if (!text) return [];
    const re = /(?:https?:\/\/|www\.)[^\s<>"'()]+|\b(?:[a-zA-Z0-9-]+\.)+(?:com|net|org|gov|edu|tr|xyz|top|click|site|online|info|icu|vip|shop|ly|co|io|me|cc|ru|pro|cfd|sbs)(?:\/[^\s<>"'()]*)?/gi;
    const matches = text.match(re) || [];
    const seen = new Set();
    const out = [];
    for (const m of matches) {
      const u = m.replace(/[.,;:!?)\]}"']+$/, "");
      if (u.includes("@") && !u.includes("://")) continue;
      const k = u.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(u);
      }
    }
    return out;
  }

  function analyzeUrl(rawUrl) {
    let normalized = rawUrl.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = "http://" + normalized;
    let parsed;
    try {
      parsed = new URL(normalized);
    } catch {
      return { url: rawUrl, hostname: "", score: 0, is_official_tr_brand: false, matched_brand: null, findings: [] };
    }

    const hostname = (parsed.hostname || "").toLowerCase().replace(/\.$/, "");
    const pathAndQuery = (parsed.pathname || "") + (parsed.search || "");
    const findings = [];
    let score = 0;

    for (const [brandName, officialDomains] of Object.entries(TR_PROTECTED_BRANDS)) {
      if (isOfficialDomain(hostname, officialDomains)) {
        if (/^http:\/\//i.test(rawUrl)) {
          findings.push({
            code: "HTTP_NO_TLS",
            title: "Şifresiz HTTP Bağlantısı",
            detail: "Resmi alan adı olsa bile bağlantı HTTPS yerine şifresiz HTTP kullanıyor.",
            weight: 10,
            severity: "low",
          });
          score += 10;
        } else {
          findings.push({
            code: "OFFICIAL_TR_BRAND",
            title: `Doğrulanmış Resmi Alan Adı (${brandName})`,
            detail: `'${hostname}' alan adı ${brandName} resmi alan adı listesiyle eşleşmektedir.`,
            weight: 0,
            severity: "info",
          });
        }
        return { url: rawUrl, hostname, score, is_official_tr_brand: true, matched_brand: brandName, findings };
      }
    }

    const registrable = getRegistrableDomain(hostname);
    const domainLabel = registrable.split(".")[0];
    const normHost = normalizeLeet(hostname);
    const normLabel = normalizeLeet(domainLabel);
    let matchedBrand = null;

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      findings.push({
        code: "IP_URL",
        title: "Alan Adı Yerine Doğrudan IP Adresi",
        detail: `Bağlantı alan adı yerine doğrudan IP adresi (${hostname}) kullanıyor; kurumsal hizmetler bu yöntemi kullanmaz.`,
        weight: 35,
        severity: "high",
      });
      score += 35;
    }

    if (hostname.includes("xn--") || /[^\x00-\x7F]/.test(hostname)) {
      findings.push({
        code: "HOMOGRAPH_PUNYCODE",
        title: "Punycode / Benzer Karakter (Homograph) Riski",
        detail: "Alan adında uluslararası/benzer görünüşlü karakter kodlaması (xn-- veya ASCII dışı karakter) tespit edildi.",
        weight: 35,
        severity: "high",
      });
      score += 35;
    }

    if (URL_SHORTENERS.has(registrable)) {
      findings.push({
        code: "URL_SHORTENER",
        title: "Kısaltılmış Bağlantı (Hedef Gizli)",
        detail: `'${registrable}' gibi kısaltma servisleri gerçek hedef siteyi gizlemek için oltalama saldırılarında sıkça kullanılır.`,
        weight: 22,
        severity: "medium",
      });
      score += 22;
    }

    const compactHost = normHost.replace(/[^a-z0-9]/g, "");
    for (const [kw, [brandName, officialDomains]] of Object.entries(BRAND_KEYWORDS)) {
      const kwClean = kw.replace(/-/g, "");
      if (compactHost.includes(kwClean) && !isOfficialDomain(hostname, officialDomains)) {
        matchedBrand = brandName;
        findings.push({
          code: "BRAND_IMPERSONATION",
          title: `Marka / Kurum Taklidi Şüphesi (${brandName})`,
          detail: `Bağlantı '${brandName}' adını içeriyor ancak resmi alan adı (${officialDomains.join(", ")}) üzerinde barınmıyor.`,
          weight: 42,
          severity: "high",
        });
        score += 42;
        break;
      }
    }

    if (!matchedBrand && normLabel.length >= 5) {
      outer: for (const [brandName, officialDomains] of Object.entries(TR_PROTECTED_BRANDS)) {
        for (const off of officialDomains) {
          const offLabel = off.split(".")[0];
          if (offLabel.length < 5) continue;
          const dist = levenshtein(normLabel, offLabel);
          if (dist >= 1 && dist <= 2) {
            matchedBrand = brandName;
            findings.push({
              code: "TYPOSQUATTING",
              title: `Harf Benzerliği (Typosquatting) - ${brandName}`,
              detail: `'${domainLabel}' alan adı, resmi '${off}' adresine ${dist} harf farkla çok benziyor; kullanıcıyı yanıltma amaçlı olabilir.`,
              weight: 40,
              severity: "high",
            });
            score += 40;
            break outer;
          }
        }
      }
    }

    if ((hostname.includes("gov-tr") || hostname.includes("gov.tr.") || hostname.includes("com-tr")) && !hostname.endsWith(".gov.tr")) {
      findings.push({
        code: "FAKE_GOV_TR",
        title: "Sahte Resmi Uzantı Aldatmacası",
        detail: "Alan adında 'gov.tr' veya 'gov-tr' ifadesi geçiyor ancak site gerçek bir .gov.tr uzantısında değil.",
        weight: 38,
        severity: "high",
      });
      score += 38;
    }

    for (const tld of SUSPICIOUS_TLDS) {
      if (hostname.endsWith(tld)) {
        findings.push({
          code: "SUSPICIOUS_TLD",
          title: `Yüksek Riskli Alan Adı Uzantısı (${tld})`,
          detail: `'${tld}' uzantısı düşük maliyetli olduğu için oltalama kampanyalarında yoğun biçimde kullanılmaktadır.`,
          weight: 20,
          severity: "medium",
        });
        score += 20;
        break;
      }
    }

    const dotCount = (hostname.match(/\./g) || []).length;
    const hyphenCount = (hostname.match(/-/g) || []).length;
    if (dotCount >= 3) {
      findings.push({
        code: "EXCESSIVE_SUBDOMAINS",
        title: "Karmaşık / Çok Katmanlı Alt Alan Adı",
        detail: `Alan adında ${dotCount} adet nokta bulunuyor; gerçek kök alan adını (${registrable}) gizlemek için kullanılabilir.`,
        weight: 15,
        severity: "medium",
      });
      score += 15;
    }
    if (hyphenCount >= 2) {
      findings.push({
        code: "EXCESSIVE_HYPHENS",
        title: "Çok Sayıda Tire (-) İçeren Alan Adı",
        detail: `Alan adında ${hyphenCount} adet tire bulunuyor; resmi kurum ve bankalar genelde bu yapıyı kullanmaz.`,
        weight: 14,
        severity: "medium",
      });
      score += 14;
    }

    if (rawUrl.includes("@")) {
      findings.push({
        code: "AT_SYMBOL_TRICK",
        title: "URL İçinde '@' Yönlendirme Hilesi",
        detail: "Tarayıcılar '@' işaretinden önceki kısmı yok sayar; bu yöntem sahte adres göstermek için kullanılır.",
        weight: 35,
        severity: "high",
      });
      score += 35;
    }

    const lowerPath = pathAndQuery.toLowerCase();
    const matchedTokens = SUSPICIOUS_PATH_TOKENS.filter((t) => lowerPath.includes(t));
    if (matchedTokens.length) {
      const weight = Math.min(18, 8 + matchedTokens.length * 4);
      findings.push({
        code: "SUSPICIOUS_PATH",
        title: "Hassas İşlem İçeren Bağlantı Yolu",
        detail: `Bağlantı yolunda hassas/doğrulama ifadeleri tespit edildi: ${matchedTokens.slice(0, 4).join(", ")}.`,
        weight,
        severity: weight >= 12 ? "medium" : "low",
      });
      score += weight;
    }

    if (/^http:\/\//i.test(rawUrl)) {
      findings.push({
        code: "NO_HTTPS",
        title: "HTTPS Şifrelemesi Yok",
        detail: "Bağlantı güvenli HTTPS yerine şifresiz HTTP protokolünü kullanıyor.",
        weight: 10,
        severity: "low",
      });
      score += 10;
    }

    return {
      url: rawUrl,
      hostname,
      score: Math.min(100, score),
      is_official_tr_brand: false,
      matched_brand: matchedBrand,
      findings,
    };
  }

  function analyzeTurkishText(text) {
    if (!text || !text.trim()) return { score: 0, categories_triggered: [], findings: [] };
    const norm = trNormalize(text);
    const findings = [];
    const categories = [];
    let score = 0;

    for (const [code, title, detail, baseWeight, patterns] of SOCIAL_ENGINEERING_PATTERNS) {
      const matched = patterns.filter((p) => norm.includes(trNormalize(p)));
      if (matched.length) {
        categories.push(code);
        const bonus = Math.min(10, (matched.length - 1) * 4);
        const w = baseWeight + bonus;
        score += w;
        findings.push({
          category: code,
          title,
          detail,
          matched_terms: matched.slice(0, 5),
          weight: w,
          severity: w >= 24 ? "high" : w >= 16 ? "medium" : "low",
        });
      }
    }

    const highPressure = ["URGENCY", "FEAR_LEGAL", "CREDENTIAL_HARVEST", "DELIVERY_SCAM"].some((c) => categories.includes(c));
    if (categories.includes("OFFICIAL_LURE") && highPressure) {
      score += 12;
      findings.push({
        category: "COMBINED_PATTERN",
        title: "Yüksek Riskli Sosyal Mühendislik Kombinasyonu",
        detail: "Resmi kurum/banka adı ile aciliyet, korku veya bilgi talebi aynı mesajda birleştirilmiş.",
        matched_terms: [],
        weight: 12,
        severity: "high",
      });
    }

    const letters = text.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g, "");
    const uppers = letters.replace(/[^A-ZÇĞİÖŞÜ]/g, "").length;
    const upperRatio = letters.length >= 20 ? uppers / letters.length : 0;
    const exclCount = (text.match(/!/g) || []).length;
    if (upperRatio > 0.45 || exclCount >= 3) {
      score += 8;
      findings.push({
        category: "PANIC_STYLE",
        title: "Dikkat Çekici / Panik Oluşturan Yazım Biçimi",
        detail: "Aşırı büyük harf veya çoklu ünlem kullanımı, kullanıcıyı acele ettirmeye yönelik tipik bir işarettir.",
        matched_terms: [],
        weight: 8,
        severity: "low",
      });
    }

    return { score: Math.min(100, score), categories_triggered: categories, findings };
  }

  function buildActions(riskCode, hasUrls, matchedBrands) {
    if (riskCode === "HIGH") {
      const actions = [
        "Bu bağlantıya kesinlikle tıklamayın; açtıysanız şifre, TC kimlik veya kart bilgisi girmeyin.",
        "Mesajı gönderen numarayı/adresi engelleyin ve silin.",
      ];
      if (matchedBrands.length) {
        actions.push(`İşlemi kontrol etmek için ${matchedBrands.join(", ")} resmi mobil uygulamasını veya tarayıcıya kendiniz yazdığınız resmi adresi kullanın.`);
      } else {
        actions.push("İlgili kurum veya bankayı yalnızca resmi telefon numarasından arayarak teyit edin.");
      }
      actions.push("Bilgi girdiyseniz hemen kartınızı geçici olarak kapatın ve şifrelerinizi değiştirin.");
      return actions;
    }
    if (riskCode === "MEDIUM") {
      const actions = [
        "Kesin bir tehdit doğrulanmasa da şüpheli göstergeler mevcut; temkinli yaklaşın.",
        "Mesajdaki bağlantı yerine ilgili kurumun resmi uygulamasından veya web sitesinden kontrol yapın.",
      ];
      if (hasUrls) actions.push("Alan adını karakter karakter kontrol edin; kısaltılmış veya tanımadığınız adreslerde giriş yapmayın.");
      return actions;
    }
    return [
      "Belirgin bir oltalama göstergesi tespit edilmedi.",
      "Yine de şifre veya ödeme bilgisi girmeden önce tarayıcı adres çubuğundaki alan adını ve HTTPS kilidini doğrulayın.",
    ];
  }

  function analyzeSubmission({ text = "", url = "" }) {
    const t0 = performance.now();
    const rawText = (text || "").trim();
    const rawUrl = (url || "").trim();

    const maskRes = maskSensitiveData(rawText);
    const safeText = maskRes.masked_text;

    const urls = [];
    if (rawUrl) urls.push(rawUrl);
    for (const u of extractUrls(safeText)) {
      if (!urls.some((x) => x.toLowerCase() === u.toLowerCase())) urls.push(u);
    }

    const urlResults = urls.map(analyzeUrl);
    const nlpResult = safeText ? analyzeTurkishText(safeText) : { score: 0, findings: [] };

    const maxUrlScore = urlResults.length ? Math.max(...urlResults.map((u) => u.score)) : 0;
    const nlpScore = nlpResult.score;
    const allOfficial = urlResults.length > 0 && urlResults.every((u) => u.is_official_tr_brand);
    const anyImp = urlResults.some((u) =>
      u.findings.some((f) => ["BRAND_IMPERSONATION", "TYPOSQUATTING", "FAKE_GOV_TR", "HOMOGRAPH_PUNYCODE"].includes(f.code))
    );

    let combined = 0;
    if (urlResults.length && safeText) {
      if (allOfficial && nlpScore < 55) {
        combined = Math.round(maxUrlScore * 0.4 + nlpScore * 0.35);
      } else if (anyImp) {
        combined = Math.min(100, Math.round(Math.max(maxUrlScore, maxUrlScore * 0.72 + nlpScore * 0.45)));
      } else {
        combined = Math.min(100, Math.round(maxUrlScore * 0.6 + nlpScore * 0.55));
      }
    } else if (urlResults.length) {
      combined = maxUrlScore;
    } else {
      combined = nlpScore;
    }

    let risk_code, risk_level, human_review_required, confidence;
    if (combined >= 60) {
      risk_code = "HIGH";
      risk_level = "Yüksek Risk (Oltalama Şüphesi)";
      human_review_required = false;
      confidence = Math.min(0.97, Number((0.75 + (combined - 60) * 0.0055).toFixed(2)));
    } else if (combined >= 30) {
      risk_code = "MEDIUM";
      risk_level = "Şüpheli (İnsan Kontrolü Önerilir)";
      human_review_required = true;
      confidence = Number((0.62 + (combined - 30) * 0.004).toFixed(2));
    } else {
      risk_code = "LOW";
      risk_level = "Düşük Risk";
      human_review_required = false;
      confidence = Math.min(0.95, Number((0.88 - combined * 0.005).toFixed(2)));
    }

    const matchedBrands = [...new Set(urlResults.filter((u) => u.matched_brand && !u.is_official_tr_brand).map((u) => u.matched_brand))];
    let summary;
    if (risk_code === "HIGH") {
      summary = matchedBrands.length
        ? `Bu içerik ${matchedBrands.join(", ")} taklidi ve oltalama göstergeleri taşıyor (Risk Skoru: ${combined}/100). Bağlantıya tıklamamanız önerilir.`
        : `İçerikte güçlü oltalama ve sosyal mühendislik göstergeleri tespit edildi (Risk Skoru: ${combined}/100).`;
    } else if (risk_code === "MEDIUM") {
      summary = `Bazı şüpheli işaretler bulundu (Risk Skoru: ${combined}/100). Hatalı karar riskine karşı işlemi resmi kanallardan manuel doğrulamanız önerilir.`;
    } else {
      const offNames = [...new Set(urlResults.filter((u) => u.is_official_tr_brand && u.matched_brand).map((u) => u.matched_brand))];
      summary = allOfficial && offNames.length
        ? `Bağlantı doğrulanmış resmi alan adı (${offNames.join(", ")}) ile eşleşiyor ve belirgin bir tehdit tespit edilmedi (Risk Skoru: ${combined}/100).`
        : `Belirgin bir oltalama göstergesi tespit edilmedi (Risk Skoru: ${combined}/100).`;
    }

    const elapsed = Number((performance.now() - t0).toFixed(2));
    return {
      risk_score: combined,
      risk_level,
      risk_code,
      confidence,
      summary,
      human_review_required,
      recommended_actions: buildActions(risk_code, urlResults.length > 0, matchedBrands),
      kvkk_masking: maskRes,
      layer_scores: { url_layer: maxUrlScore, nlp_layer: nlpScore, combined },
      url_results: urlResults,
      nlp_findings: nlpResult.findings,
      processing_ms: elapsed,
    };
  }

  return { analyzeSubmission, maskSensitiveData, analyzeUrl, analyzeTurkishText };
})();
