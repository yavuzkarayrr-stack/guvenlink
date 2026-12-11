# GüvenLink — Türkçe Odaklı, KVKK Uyumlu Çok Katmanlı Oltalama (Phishing) Kalkanı

**GüvenLink**, Türkiye'deki bireysel kullanıcıları ve KOBİ'leri hedef alan sahte e-Devlet, HGS, PTT/kargo, banka, icra ve sosyal mühendislik tabanlı oltalama (*phishing*) saldırılarını **sıfır-gün (zero-day)** yaklaşımla tespit eden, **açıklanabilir** ve **KVKK uyumlu** bir siber güvenlik platformudur.

---

## Temel Özellikler

1. **KVKK Veri Maskeleme Katmanı (`kvkk_masker.py`)**
   - Analize gönderilen SMS/e-posta metinlerindeki **TC Kimlik No** (algoritmik checksum doğrulamalı), **IBAN**, **kredi/banka kartı numarası** (Luhn doğrulamalı), **GSM telefon** ve **e-posta** adreslerini işleme öncesinde otomatik maskeler.
   - **Sıfır veri saklama (Stateless):** Kullanıcı verileri hiçbir veritabanında tutulmaz.
2. **Yerel Marka Taklidi ve URL Analiz Motoru (`url_analyzer.py`)**
   - Türkiye'de en sık taklit edilen 25+ resmi kurum, banka, kargo ve e-ticaret markasının resmi alan adlarını doğrular.
   - **Levenshtein mesafesi ile Typosquatting**, leet-speak (`z1raat` → `ziraat`), **Punycode / Homograph (`xn--`)**, sahte `.gov.tr` alt alan adı, IP-URL, `@` yönlendirme hilesi, URL kısaltıcı ve şüpheli TLD tespitlerini tek katmanda birleştirir.
3. **Türkçe Sosyal Mühendislik NLP Motoru (`nlp_analyzer.py`)**
   - Aciliyet/süre baskısı, icra/hukuki korkutma, şifre/kart talebi, kargo/HGS tuzağı, sahte ödül/iade ve resmi kurum taklidi kalıplarını Türkçe karakter normalizasyonu ile analiz eder.
4. **Açıklanabilir Risk Raporu ve İnsan Kontrolü (Human-in-the-Loop)**
   - Kara kutu karar vermez; `0–100` risk skorunu, katman dökümünü, sade Türkçe gerekçeleri ve somut kullanıcı aksiyonlarını sunar.
   - Belirsiz/orta riskli (`30–59`) durumlarda kesin yargı yerine **manuel doğrulama (insan kontrolü)** önererek yanlış alarm (false positive) riskini yönetir.

---

## Sistem Mimarisi

```mermaid
flowchart LR
    A["Kullanıcı Girdisi (URL / SMS / E-posta / Chrome Eklentisi)"] --> B["KVKK Maskeleme Katmanı (TCKN, IBAN, Kart, Tel, E-posta)"]
    B --> C1["Katman 1: URL & Yerel Marka Taklidi Motoru"]
    B --> C2["Katman 2: Türkçe Sosyal Mühendislik NLP Motoru"]
    C1 --> D["Birleşik Skorlama ve Karar Motoru (0-100)"]
    C2 --> D
    D --> E["Açıklanabilir Risk Raporu + İnsan Kontrolü + Aksiyon Rehberi"]
```

---

## Proje Dizin Yapısı

```text
guvenlink/
├── backend/
│   ├── app/
│   │   ├── kvkk_masker.py      # KVKK kişisel veri maskeleme (TCKN/Luhn/IBAN)
│   │   ├── url_analyzer.py     # URL, typosquatting, homograph, marka taklidi
│   │   ├── nlp_analyzer.py     # Türkçe sosyal mühendislik NLP motoru
│   │   ├── engine.py           # Çok katmanlı birleşik skorlama motoru
│   │   └── main.py             # FastAPI REST API + Swagger (/docs)
│   ├── tests/
│   │   ├── dataset.json        # 40 örneklik Türkçe doğrulama veri seti
│   │   └── test_engine.py      # Birim testleri ve benchmark scripti
│   └── requirements.txt
├── frontend/
│   ├── index.html              # Web demo ve canlı benchmark arayüzü
│   ├── style.css
│   ├── engine.js               # Sunucusuz çalışabilen yerel JS analiz motoru
│   └── app.js
└── extension/
    ├── manifest.json           # Chrome / Edge Manifest V3 eklentisi
    ├── popup.html
    ├── popup.js
    └── engine.js
```

---

## Kurulum ve Çalıştırma

### Seçenek 1: Sıfır Kurulumla Hızlı Demo (Tarayıcı)
`frontend/index.html` dosyasına çift tıklayarak tarayıcıda doğrudan açabilirsiniz. **Test & Kıyaslama Metrikleri** sekmesinden 40 örneklik Türkçe veri setini canlı çalıştırabilirsiniz.

### Seçenek 2: FastAPI REST API + Swagger Dokümantasyonu (Python 3.10+)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- Web Arayüzü: `http://127.0.0.1:8000/`
- Swagger API Dokümantasyonu: `http://127.0.0.1:8000/docs`

### Seçenek 3: Otomatik Testler ve Benchmark
```bash
cd backend
pytest -v
python -m tests.test_engine
```

### Seçenek 4: Chrome / Edge Eklentisi Kurulumu
1. Tarayıcıda `chrome://extensions` (veya `edge://extensions`) adresini açın.
2. Sağ üstten **Geliştirici Modu (Developer Mode)** seçeneğini etkinleştirin.
3. **Paketlenmemiş öğe yükle (Load unpacked)** diyerek `extension/` klasörünü seçin.

---

## API Uç Noktaları

| Metod | Uç Nokta | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Servis durumu ve sıfır veri saklama bilgisi |
| `POST` | `/api/v1/mask` | Metindeki hassas kişisel verileri KVKK uyumlu maskeler |
| `POST` | `/api/v1/analyze` | URL ve/veya Türkçe metin için çok katmanlı risk raporu üretir (`enable_live_checks` destekli) |
| `POST` | `/api/v1/report` | KVKK uyumlu anonim oltalama ihbarı ve USOM ihbar yönlendirmesi |
| `POST` | `/api/v1/usom/sync` | Resmi USOM zararlı alan adı listesini senkronize eder |
| `GET` | `/api/v1/intel/check` | Alan adı için canlı USOM, RDAP domain yaşı ve SSL kontrolü yapar |

---

## Lisans
Bu proje açık kaynaklı olarak geliştirilmektedir (MIT Lisansı).
