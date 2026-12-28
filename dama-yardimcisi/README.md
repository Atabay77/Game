# Dama Yardımcısı

**İndir:** [DamaYardimcisi-1.0.0.apk](https://github.com/Atabay77/Game/raw/claude/fervent-ritchie-9os26e/dama-yardimcisi/DamaYardimcisi-1.0.0.apk) (3,2 MB, Android 8 ve üstü, bütün telefonlar)

Ekrandaki dama oyununa bakar, sıra sana gelince oynayacağın taşı ve gideceği yeri mavi okla gösterir.
Bilgisayara (bota) karşı oynarken yardım için yapıldı. İnternet kullanmaz, hiçbir yere bir şey göndermez, senin yerine oynamaz.

## Kurulum ve kullanım

1. APK'yı kur, aç, **Başlat**'a bas.
2. «Diğer uygulamaların üstünde gösterme» iznini aç, geri dön; ekranı görme iznine «Başlat» de.
   Android 15'te izin düğmesi kapalıysa: Ayarlar → Uygulamalar → Dama Yardımcısı → sağ üst ⋮ → «Kısıtlanmış ayarlara izin ver».
3. Oyunu aç. Sıra sendeyken ok çıkar. Yuvarlak düğme: büyüteç = tahtayı arıyor, üç nokta = rakip oynuyor, ok = hamle ekranda.
   Ok yanlış görünürse yuvarlak düğmeye dokun, baştan bakar. Düğme sürüklenebilir; tahtanın üstüne bırakılırsa kenara kaçar.

Kural: «Hepsi 1 kare gider» (taş sadece öne gider ve alır, dam da 1 kare gider; Amerikan / İngiliz daması) ya da «Rus daması».
Oyunda öbür kurala uyan bir hamle görülürse program kendisi değiştirir.

## Nasıl çalışır

| Dosya | İş |
|---|---|
| `src/dama/Reader.java` | Ekran karesinde tahtayı bulur, taşları renginden okur (yer ve renkler elle verilmez, kendisi öğrenir) |
| `src/dama/Tracker.java` | Okunan dizilişlerden kimin ne oynadığını, sıranın kimde olduğunu, damları ve kuralı çıkarır |
| `src/dama/Engine.java` | Hamle arama (alfa-beta) |
| `src/dama/Gen.java`, `Rules.java` | Kurallar: hızlı üretici ve onu denetleyen yavaş, açık yazım |
| `src/dama/Eval.java` | Konum puanı; tabloları motor kendi kendine oynayarak öğrendi (`veri/*.eval`) |
| `src/dama/Ends.java` | En çok 4 taşlı bütün oyun sonlarının kesin sonucu (`veri/*.ends`) |
| `src/dama/Helper.java`, `Arrow.java` | Hepsini birleştirir, okun yerini hesaplar |
| `android/` | Program: tek ekran, ekran yakalama servisi, ok ve yuvarlak düğme |

`src/dama` Android'e bağlı değildir; aynı kod bilgisayarda da çalışır ve orada denenir.

## Derleme ve denemeler

`build.sh` başında gerekenler yazar (Google SDK'sı gerekmez). İmza anahtarı depoda yoktur; yeni sürüm eskisinin üstüne
kurulsun diye aynı anahtarla imzalanmalıdır (sertifika SHA-256: `0d5391e4…d8fb`).

- `tools/dama/GenTest` kuralları bilinen hamle sayılarıyla ve 800.000 rastgele konumda karşılaştırır.
- `tools/dama/ReadTest` tek ekran görüntüsünü okur, `tools/dama/GameSim` gerçek görüntüden kesilmiş taşlarla animasyonlu oyunlar oynatır.
- `tools/ui/EkranResmi` programın ekranlarını çizer, `tools/ui/ServisDenemesi` ekran yakalama servisini baştan sona çalıştırır (Robolectric).
- `tools/dama/Lab` motorları karşılaştırır ve öğrenme oyunları üretir, `Train` puan tablolarını, `EndsBuild` oyun sonu tablolarını yapar.

## Çalışma günlüğü

**28.12.2026 — 1.0.0**
- Motor bu proje için yazıldı (hazır Rus daması motoru bu ortamda çalıştırılamadı). Kuralları: Amerikan 1–11, Rus 1–8 ve 11 yarım hamlede
  bilinen hamle sayılarıyla aynı; 800.000 rastgele dizilişte hızlı ve yavaş üretici aynı.
- Puan tabloları 6 tur kendi kendine oynayarak öğrenildi. Amerikan daması kazançları (Elo, hamle başına 2000 konum): elle yazılana göre +127, sonra +139, +90, +67, +34, +7;
  Rus daması: +176, +41, +48, +16, +10, +2. Son turlar az kazandırdı, arama ayarlarını değiştirmek de fark etmedi. Başka bir motorla karşılaştırılmadı.
- Okuma: gerçek ekran görüntüsünde 24 taşın hepsi ve oynayabilen taşlar doğru. Taklit oyunlarda (6 ayrı dam görünüşü, iki kural, animasyon, seçim ışıkları,
  açılan pencere, tahtanın üstünden geçen düğme, arka arkaya oyun, renk değişimi) son sürüm 336 oyunda 6629 hamleyi hatasız okudu;
  rakip oynadıktan ortalama 0,8–0,9 sn sonra ok çıktı (0,6 sn'si düşünme).
- Bu denemelerde bulunup düzeltilenler: düğme tahtayı örtünce yanlış okuma, tahta açılırken renk öğrenme, oyun sonunda renklerin yer değiştirmesi, altın süslü dam,
  pencere kapanınca okun geri gelmemesi, yeni oyunda 5 sn bekleme.
- APK'daki kod geri açılıp bilgisayarda çalıştırıldı: motor sonuçları aynı, servis ve ekranlar (Robolectric) çalışıyor.
- **Denenmeyen:** gerçek telefon; oyunun kendi dam görünüşü (henüz görülmedi).
