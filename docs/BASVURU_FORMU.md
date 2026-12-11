# GüvenLink — Proje Başvuru Formu (Kopyala-Yapıştır Hazır)

> [!TIP]
> Aşağıdaki metinler formdaki **azami karakter sınırlarının altında** kalacak şekilde hazırlanmıştır. Yalnızca köşeli parantez içindeki kişisel bilgilerini (`[Adınız Soyadınız]`, `[GitHub Kullanıcı Adınız]`) kendi bilgilerinle değiştirmen yeterlidir.

---

## PROJE BAŞVURU BİLGİLERİ

- **Proje Adı:** GüvenLink
- **Proje Teması:** Siber Güvenlik ve Dijital Güven
- **Proje Odak Uygulama Alanı:** Dijital güven, veri gizliliği ve mahremiyet odaklı çözümler
- **Proje Sahibi / Ekip:** `[Adınız Soyadınız]` (Bireysel Başvuru)

---

## 1. EKİP YAPISI VE YETKİNLİKLER *(Azami 1200 Karakter)*

Proje, bireysel girişimci `[Adınız Soyadınız]` tarafından yürütülmektedir. Proje sahibi; algoritma geliştirme, sayısal analiz ve yazılım mühendisliği yetkinliğine sahiptir. GüvenLink kapsamında mimari tasarım, çekirdek analiz motorlarının (KVKK maskeleme, URL/typosquatting ve Türkçe sosyal mühendislik NLP) Python (FastAPI) ve JavaScript ile kodlanması, web arayüzü, tarayıcı eklentisi ve ürün yönetimi sorumluluklarını üstlenmektedir.

Projeye haftada 20–25 saat düzenli zaman ayrılmaktadır. Ekipte eksik olan yetkinlikler; kurumsal siber güvenlik satışı (B2B iş geliştirme), KVKK/bilişim hukuku danışmanlığı ve ileri düzey kullanıcı arayüzü tasarımıdır. Bu alanlarda programın sunacağı mentorluk ağı, üniversite/teknopark danışmanları ve siber güvenlik topluluklarından dış destek alınması planlanmaktadır. MVP sonrası ilk pilot aşamasında bir UI/UX tasarımcısı ve bir iş geliştirme uzmanının ekibe dahil edilmesi hedeflenmektedir.

---

## 2. PROJENİN KISA ÖZETİ *(Azami 1000 Karakter)*

GüvenLink, Türkiye'deki bireysel kullanıcıları ve KOBİ'leri hedef alan sahte e-Devlet, HGS, PTT/kargo, banka, icra ve sosyal mühendislik tabanlı oltalama (phishing) saldırılarını gerçek zamanlı ve açıklanabilir biçimde tespit eden KVKK uyumlu bir güvenlik platformudur.

Yabancı güvenlik araçları genellikle kara listelere dayandığı için yeni açılan Türkçe dolandırıcılık sitelerini saatlerce kaçırmaktadır. GüvenLink ise üç katmanlı bir yaklaşımla çalışır: (1) Analiz öncesi TC kimlik, IBAN, kart ve telefon verilerini maskeleyen KVKK katmanı, (2) 25+ yerel kurum/banka için typosquatting ve homograph tespiti yapan URL motoru, (3) aciliyet, korku ve icra baskısını yakalayan Türkçe NLP motoru.

Python (FastAPI), JavaScript web arayüzü ve Chrome/Edge eklentisi ile çalışan MVP hazır durumdadır. Temel fayda; kullanıcıya kara kutu skor yerine sade Türkçe gerekçe ve güvenli aksiyon sunarak finansal kayıpları önlemektir.

---

## 3. PROBLEM, İHTİYAÇ VE HEDEF KULLANICI *(Azami 1800 Karakter)*

Türkiye'de dijital bankacılık, e-Devlet ve e-ticaret kullanımının artmasıyla birlikte Türkçe oltalama (phishing) ve sosyal mühendislik saldırıları günlük yaşamın en yaygın siber tehditlerinden biri haline gelmiştir. Saldırganlar özellikle "ödenmemiş HGS/otoyol borcu", "eksik kargo adresi", "UYAP icra/uzlaşma dosyası" ve "banka kartınız bloke edilecek" temalı SMS, e-posta ve sahte web siteleriyle kullanıcıların şifre, kart ve kimlik bilgilerini ele geçirmektedir.

Bu problemden hem dijital okuryazarlığı sınırlı bireysel kullanıcılar hem de özel güvenlik ekibi bulunmayan KOBİ çalışanları her gün doğrudan etkilenmektedir. USOM (Ulusal Siber Olaylara Müdahale Merkezi) verileri, Türkiye'de her yıl on binlerce yeni zararlı/oltalama alan adının engellendiğini göstermekte; ancak kara liste tabanlı koruma saldırı başladıktan sonra devreye girdiği için ilk saatlerde ciddi maddi kayıplar yaşanmaktadır.

Mevcut alternatifler (Google Safe Browsing, VirusTotal, kurumsal antivirüsler) ağırlıklı olarak global kara listelere odaklanmakta, Türkçe manipülasyon dilini ve yerel kurum taklitlerini geç tespit etmekte veya yalnızca "tehlikeli" uyarısı verip gerekçeyi açıklamamaktadır. Ayrıca şüpheli SMS'leri genel amaçlı sohbet botlarına yapıştırmak ciddi KVKK ve veri sızıntısı riski doğurmaktadır.

Projede son kullanıcı (bireyler ve şirket çalışanları) ile ödeme yapan müşteri (KOBİ'ler, kurumlar ve API tüketen finans/e-ticaret şirketleri) B2B modelde ayrışmakta; B2C tarafta ise bireysel kullanıcılar freemium modelle doğrudan müşteriye dönüşmektedir.

---

## 4. ÇÖZÜM, SAĞLADIĞI DEĞER VE ÖZGÜNLÜK *(Azami 2200 Karakter)*

GüvenLink, kullanıcının şüphelendiği bir bağlantıyı, SMS'i veya e-posta metnini web arayüzüne yapıştırmasıyla ya da Chrome/Edge tarayıcı eklentisi üzerinden ziyaret ettiği sayfayı tek tıkla kontrol etmesiyle çalışır. Sistem saniyenin altında bir sürede 0–100 arası risk skoru, sade Türkçe açıklama ve somut güvenlik aksiyonları üretir.

Kullanıcıya sağlanan somut değer; teknik bilgisi olmayan bir kişinin dahi dolandırıcılık girişimini tıklamadan önce fark etmesi, yanlış alarm durumlarında resmi kanala yönlendirilmesi ve kişisel verilerinin korunmasıdır.

En önemli 3 özgün özellik:
1. **Türkiye Odaklı Sıfır-Gün (Zero-Day) Marka Taklidi ve Türkçe NLP Motoru:** Kara listeye bağımlı kalmadan e-Devlet, GİB, UYAP, PTT, HGS, Türk bankaları ve kargo firmalarına yönelik Levenshtein tabanlı typosquatting, leet-speak (`z1raat`), punycode/homograph ve Türkçe sosyal mühendislik (icra, korku, aciliyet, sahte iade) kalıplarını birleşik olarak analiz eder.
2. **Analiz Öncesi KVKK Veri Maskeleme (Privacy-by-Design):** Metin içindeki TC kimlik (checksum doğrulamalı), kredi kartı (Luhn doğrulamalı), IBAN, telefon ve e-posta verileri işleme alınmadan önce yerel olarak anonimleştirilir ve sıfır veri saklama (stateless) prensibiyle hiçbir kayıt tutulmaz.
3. **Açıklanabilir Risk Raporu ve İnsan Kontrolü (Human-in-the-Loop):** Kara kutu karar vermez; hangi bulgunun skoru ne kadar artırdığını gösterir. Belirsiz/orta riskli (30–59) durumlarda kesin yargı yerine manuel doğrulama önererek yanlış pozitif kaynaklı kullanıcı kaybını önler.

Taklit edilmesini zorlaştıran unsurlar; Türkçe oltalama kalıpları ve yerel marka veritabanı üzerinde sürekli büyüyen etiketli Türkçe veri seti, düşük gecikmeli hibrit kural+YZ mimarisi ve tarayıcı içi yerel çalışma yeteneğidir. Fikrî mülkiyet tarafında yazılım telifi, marka tescili ve hibrit Türkçe sosyal mühendislik skorlama yöntemi için faydalı model/patent araştırması planlanmaktadır.

---

## 5. ÜRÜN YAPISI, TEKNİK ALTYAPI VE UYGULANABİLİRLİK *(Azami 3000 Karakter)*

**Girdi–İşlem–Çıktı Yapısı ve Bileşenler:**
Kullanıcı girdisi (URL, SMS/e-posta metni veya aktif tarayıcı sekmesi) önce KVKK Maskeleme Modülünden (`kvkk_masker.py`) geçer. Anonimleştirilen veri paralel olarak iki analiz katmanına iletilir:
- **Katman 1 — URL ve Marka Taklidi Motoru (`url_analyzer.py`):** 25+ yerel resmi kurum/banka alan adı doğrulaması, Levenshtein mesafesi ile typosquatting, punycode (`xn--`), sahte `.gov.tr` alt alan adı, IP-URL, `@` yönlendirme hilesi, URL kısaltıcı ve şüpheli TLD/yol analizi yapar.
- **Katman 2 — Türkçe Sosyal Mühendislik NLP Motoru (`nlp_analyzer.py`):** Türkçe karakter normalizasyonu ile 7 manipülasyon kategorisini (aciliyet, hukuki/icra tehdidi, kimlik/kart talebi, kargo/HGS tuzağı, sahte ödül, kurum taklidi, eylem çağrısı) bağlamsal ağırlıklarla skorlar.
- **Birleşik Karar Motoru (`engine.py`):** Katman skorlarını birleştirerek `0–100` risk puanı, güven düzeyi, açıklanabilir Türkçe rapor ve aksiyon önerileri üretir.

**Teknoloji Yığını:** Backend Python 3.10+ ve FastAPI (otomatik OpenAPI/Swagger `/docs`), frontend modern HTML/CSS/JavaScript (sunucusuz yerel çalışma destekli `engine.js`), tarayıcı eklentisi Chrome/Edge Manifest V3. Sonraki fazda canlı WHOIS/SSL/DNS sorguları, görsel marka taklidi kontrolü ve ince ayarlı (fine-tuned) hafif Türkçe BERT/LLM sınıflandırıcısı eklenecektir.

**Yapay Zekâ, İnsan Kontrolü ve Hatalı Çıktı Yönetimi:**
Model/algoritma görevi metin ve URL'deki oltalama olasılığını açıklanabilir alt bulgularla sınıflandırmaktır. Halüsinasyon ve yanlış pozitif riskini azaltmak için deterministik kural/doğrulama katmanı (resmi alan adı beyaz listesi + yapısal kontroller) karar ağırlığının merkezindedir. Orta riskli (`30–59`) çıktılarda sistem otomatik olarak `human_review_required: true` bayrağı açarak kullanıcıyı resmi uygulamadan manuel teyide yönlendirir.

**Veri Güvenliği, KVKK ve Risk Azaltma:**
Sistem durumsuz (stateless) tasarlanmıştır; kullanıcı mesajları veritabanına yazılmaz. TCKN/Luhn/IBAN/telefon verileri analiz öncesi maskelenir. Ölçeklenebilirlik için FastAPI mikroservisleri konteyner (Docker) ile yatay ölçeklenebilir, tarayıcı eklentisi ise ilk katmanı doğrudan istemcide çalıştırarak sunucu maliyetini düşürür. Başlıca teknik risk olan saldırganların yeni kalıplar üretmesi riskine karşı modüler kural güncellemesi ve anonim geri bildirim döngüsü kurgulanmıştır.

**Kod Deposu ve Dokümantasyon:**
- GitHub Deposu: `https://github.com/yavuzkarayrr-stack/guvenlink`
- API Dokümantasyonu: FastAPI Swagger (`/docs`), Mimari Şema ve Kurulum Rehberi: `README.md`

---

## 6. PAZAR POTANSİYELİ, REKABET VE İŞ MODELİ *(Azami 2400 Karakter)*

**Hedef Pazar ve Büyüklük (TAM/SAM/SOM):**
Hedef coğrafya ilk aşamada Türkiye, ikinci aşamada Türkçe/bölgesel (MENA ve Doğu Avrupa) pazarlardır.
- **TAM (Toplam Pazar):** Küresel anti-phishing ve e-posta/web güvenliği yazılım pazarı (yıllık multi-milyar dolarlık ve hızla büyüyen segment).
- **SAM (Hizmet Verilebilir Pazar):** Türkiye'de aktif dijital bankacılık kullanan 40+ milyon birey ve siber güvenlik bütçesi kısıtlı 3,5+ milyon KOBİ (özellikle e-ticaret, finans, muhasebe ve lojistik işletmeleri).
- **SOM (İlk 24 Ay Erişilebilir Pazar):** İlk yıl 10.000+ ücretsiz tarayıcı eklentisi kullanıcısı, %3–5 dönüşümle 300–500 bireysel Pro abone ve 30–50 KOBİ/kurumsal müşteri hedeflenmektedir.

**Rekabet Analizi ve Üstünlükler:**
Küresel rakipler Google Safe Browsing, Netcraft ve VirusTotal; Türkiye'deki rakipler ise kurumsal ölçekte çalışan Keepnet Labs ve Phishup, yalnızca kara listeye bakan USOM eklentileri (USOM URL Blocker vb.) ve tekil tarayıcı eklentileridir (Alparslan, WebShield). Keepnet ve Phishup yüksek bütçeli büyük kurumlara odaklanırken, USOM eklentileri yeni açılan sıfır-gün siteleri kaçırmaktadır. GüvenLink ise Türkiye'de ilk kez şu 4 bileşeni tek çatıda birleştirir: (1) sıfır-gün yerel marka taklidi + otomatik tarayıcı uyarı bandı, (2) Türkçe SMS/e-posta sosyal mühendislik NLP analizi, (3) analiz öncesi KVKK kişisel veri maskeleme, (4) tek tıkla USOM'a (`usom.gov.tr/ihbar`) resmi ihbar ve açık REST API.

**İş ve Gelir Modeli:**
- **B2C Freemium:** Temel web ve tarayıcı eklentisi ücretsiz; Pro paket (anlık koruma, aile koruması, gelişmiş analiz) aylık düşük abonelik ücreti.
- **B2B SaaS (Ana Gelir):** KOBİ'ler için çalışan başına aylık tarayıcı/e-posta koruma lisansı ve markalar için "kurum adını taklit eden sahte alan adlarını erken tespit" izleme paketi.
- **API Lisanslama:** Banka, fintek, kargo ve e-ticaret uygulamalarına sorgu başına API entegrasyonu.

**Maliyet ve Müşteri Edinme:**
Temel maliyetler bulut sunucu, alan adı/tehdit istihbaratı API'leri ve geliştirme giderleridir; yerel tarayıcı motoru sayesinde birim sorgu maliyeti çok düşüktür. İlk müşterilere Chrome Web Store, siber güvenlik/teknoloji toplulukları, üniversite kulüpleri, KOBİ odaları ve ücretsiz "şüpheli SMS test et" web aracı (organik SEO/sosyal medya) üzerinden ulaşılacaktır.

---

## 7. MEVCUT GELİŞİM DURUMU, TESTLER VE BAŞARI KRİTERLERİ *(Azami 2000 Karakter)*

**Mevcut Aşama (Çalışan MVP):**
GüvenLink, fikir aşamasını geçmiş olup **çalışan bir MVP (Minimum Uygulanabilir Ürün)** seviyesindedir. Tamamlanan ve çalışan bileşenler:
- KVKK kişisel veri maskeleme modülü (TCKN checksum, Luhn kart kontrolü, IBAN, GSM, e-posta),
- 25+ yerel kurum/banka veritabanlı URL, typosquatting ve homograph analiz motoru,
- 7 kategorili Türkçe sosyal mühendislik NLP motoru ve açıklanabilir karar katmanı,
- FastAPI REST API (`/api/v1/analyze`, `/api/v1/mask`, `/api/v1/report`, `/api/v1/health`, `/docs`),
- Canlı demo, USOM'a tek tıkla resmi ihbar ve dahili benchmark sekmesine sahip web arayüzü,
- Riskli sitelerde eklentiye tıklamadan otomatik uyarı bandı ve tek tıkla USOM ihbarı sunan Chrome/Edge Manifest V3 eklentisi (`v1.2.0`).

Henüz tamamlanmayan ve sonraki fazda eklenecek özellikler; canlı WHOIS/SSL/yönlendirme analizi, ekran görüntüsü/OCR tabanlı sahte arayüz tespiti ve ince ayarlı Türkçe dil modeli entegrasyonudur.

**Gerçekleştirilen Teknik Testler ve Doğrulama:**
Projede 20 gerçekçi Türkçe oltalama senaryosu (sahte e-Devlet, HGS, UYAP, PTT, banka, icra, punycode, typosquatting) ve 20 güvenli resmi/günlük örnekten oluşan 40 örneklik etiketli bir doğrulama veri seti (`dataset.json`) ve otomatik birim testleri (`test_engine.py`) oluşturulmuştur. Ayrıca web arayüzü üzerinden tek tıkla canlı kıyaslama çalıştırılabilmektedir.

**Başarı Kriterleri (KPI) ve Pilot Planı:**
- **Tespit Doğruluğu (Accuracy):** MVP hedefi >= %90, pilot sonu hedefi >= %95.
- **Yanlış Alarm Oranı (FPR):** <= %5 (resmi kurum bildirimlerinde sıfıra yakın).
- **Ortalama Analiz Süresi:** Yerel katmanda < 50 ms, tam API + canlı kontrolde < 1,5 sn.
- **Pilot Doğrulama:** 50–100 gönüllü kullanıcı ve 3–5 KOBİ ile 4 haftalık kapalı beta yapılarak gerçek SMS/link örnekleri üzerinden geri bildirim ve doğruluk ölçümü gerçekleştirilecektir.

---

## 8. YOL HARİTASI VE RİSK YÖNETİMİ *(Azami 1500 Karakter)*

**İş Paketleri ve Kilometre Taşları (Ocak–Haziran 2027):**
- **İP1 (Ocak–Şubat 2027):** Canlı WHOIS/SSL/yönlendirme kontrolü, USOM/açık tehdit istihbaratı entegrasyonu ve etiketli Türkçe veri setinin 500+ örneğe çıkarılması (Sorumlu: Proje Sahibi).
- **İP2 (Mart 2027):** Hafif Türkçe NLP/transformer modelinin ince ayarı (fine-tuning), ekran görüntüsü OCR analizi ve Chrome Web Store beta yayını.
- **İP3 (Nisan–Mayıs 2027):** 50+ bireysel kullanıcı ve 3–5 KOBİ ile kapalı pilot uygulama, KPI ölçümü ve kurumsal yönetim paneli (B2B) geliştirilmesi.
- **İP4 (Haziran 2027):** Pazara çıkış (B2C freemium + ilk B2B abonelikler). Proje dönemi sonunda TRL 6–7 (pilot ortamda doğrulanmış, pazara hazır ürün) seviyesine ulaşılacaktır.

**Riskler ve Önlemler:**
- **Teknik Risk (Saldırı Kalıplarının Değişmesi / Yanlış Pozitif):** Hibrit kural + YZ mimarisi, resmi alan adı beyaz listesi, orta riskte insan kontrolü ve haftalık veri seti güncellemesi ile azaltılacaktır.
- **Ekip / Zaman Riski (Bireysel Geliştirme):** Modüler yapı, otomasyonlu testler ve program mentorluğu ile yönetilecek; pilot aşamasında UI ve iş geliştirme desteği eklenecektir.
- **Yasal / KVKK Riski:** Sıfır veri saklama (stateless) ve analiz öncesi otomatik veri maskeleme mimarisiyle baştan önlenmiştir.
- **Pazar Riski (Bireysel Ödeme İsteksizliği):** Gelir modeli tek başına B2C'ye bağlanmayıp KOBİ/kurumsal SaaS ve API lisanslama ile dengelenmiştir.
