# Dama Yardımcısı

**İndir:** [DamaYardimcisi-1.0.2.apk](https://github.com/Atabay77/Game/raw/claude/fervent-ritchie-9os26e/dama-yardimcisi/DamaYardimcisi-1.0.2.apk) (3,2 MB, Android 8 ve üstü, bütün telefonlar). Eskisini silmeden üstüne kurulur; sonra programı açıp yeniden **Başlat**'a bas.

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
| `src/dama/Reader.java` | Ekran karesinde tahtayı bulur, taşları renginden, damı altın tacından okur; oyunun ışıklarına ve perdesine bakar (yer elle verilmez, renkleri kendisi de öğrenir) |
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
- `tools/dama/ReadTest` tek ekran görüntüsünü okur, `tools/dama/GameSim` gerçek görüntüden kesilmiş taşlarla animasyonlu oyunlar oynatır:
  `java -Dveri=veri -cp … dama.GameSim <ekran.png> <us|rus: oyunun kuralı> <oyun sayısı> <us|rus: programın başladığı kural> [karelerin klasörü]`. Ayarlar: `-Dseed=n`,
  `-Donly=n -Dtrace=true` (tek oyunun izi), `-Dhata=<ad>` (takılınca resim), `-Dorta=true` (hep oyunun ortasından başla), `-Dkombo=n` (bir hamlede en az n taş alınabilen yerden başla),
  `-Dagain=n` (düğmeye sık bas), `-Dbutton=true` (düğme tahtada başlasın), `-Dveil=<renk>`, `-Dskin=true` (başka renkler), `-Ddam=<klasör>` (dam resimleri: `dam0.png`, `dam1.png`; yoksa çizilir).
- `tools/ui/EkranResmi` programın ekranlarını çizer, `tools/ui/ServisDenemesi` ekran yakalama servisini baştan sona çalıştırır (Robolectric).
- `tools/dama/Lab` motorları karşılaştırır ve öğrenme oyunları üretir, `Train` puan tablolarını, `EndsBuild` oyun sonu tablolarını yapar.

## Çalışma günlüğü

**28.12.2026 — 1.0.2** (kullanıcı: «fazla taşı boş verelim, kazanması yeterli»)
- 1.0.1'de çok taş almaya verilen ek puan kaldırıldı; motor 1.0.0'daki hâline döndü (80 konumda aynı seçimler) ve yalnız kazanmaya bakıyor. Okuma 1.0.1 ile aynı.
- Kazanma oranı değişmedi: orta rakibe karşı ek puanla %79,0 (820 oyun), ek puansız %78,5 (834 oyun).
- Beraberlikten kaçınma ayarı (`contempt`) yeniden ölçüldü, orta rakibe karşı 280–380'er oyun: 0 / 30 / 80 / 200 için kazanılan %74 / %77 / %75 / %75, kaybedilen %2,7 / %2,0 / %2,2 / %12,9.
  İlk üçü arasındaki fark ölçüm hatası kadar, 200 çok kaybettiriyor; 30 kaldı.
- APK'nın kendi koduyla 32 taklit oyun (907 hamle) hatasız, dört gerçek ekranın dördünde de ok doğru. Gerçek telefonda henüz denenmedi.

**28.12.2026 — 1.0.1** (kullanıcının üç ekran görüntüsüne göre: «bir kez söyleyip durdu», «geri git dedi», «kendi damımın üstüne git dedi», «taş verip 3-4 taş alsın»)
- **Durma:** yemek zorunluyken oyun öbür taşlara koyu perde çekiyor, ışığı sarıdan kırmızıya çeviriyor ve tahta 83 piksel kayıyor; 1.0.0 bunları tanımıyordu.
- **Geri giden ve kendi damının üstüne giden ok:** 1.0.0 görünüşü değişen düz taşı dam sanabiliyor, altın taçlı gerçek damı tanımayıp karesini boş sayıyordu.
  Dam artık tacından tanınıyor (ortasının %47'si altın, düz taşta %0); zemini görünmeyen kare hiçbir zaman boş sayılmıyor; sarı hamle noktaları taş sayılmıyor.
- Program oyunun ortasında açılınca rengi karıştırabiliyordu: artık kenardaki düz taşlara ve oyunun ışıklarına bakıyor, dört kare üst üste aynı çıkınca karar veriyor.
  Kaçan bir kareyi birkaç hamle açıklıyorsa dam renkleri tutan seçiliyor. Kırmızı ışık, ağacın deseni yanıltmasın diye aynı karenin köşeleriyle karşılaştırılıyor.
- **Kombo:** bir hamlede alınan ikiden sonraki her taşa en çok 300 ek puan (100 = bir taş), ama yalnız sonunda öndeysem ve kazancın iki katından çok değil. 3'lü alma oyun başına
  zayıf rakibe karşı 0,14 → 0,21 ve 0,14 → 0,23; orta rakibe karşı 0,10 → 0,15 (alınan puan %88,4 → %88,7). Eski motora karşı güç aynı: +2 Elo (−6 … +9, 1300 oyun), Rus daması −2 (−11 … +8).
  4'lü alma bu kuralda çok seyrek (oyun başına 0,00). Taş verip 3'lü aldıran 480 konumun 475'inde onu oynadı, 5'inde başka bir kazanç seçti (eski motor da 476'sını buluyordu).
  Denenip bırakılanlar: rakibin hata yapmasını bekleyen tuzaklar (daha çok taş aldırmadı), değiş tokuştan kaçınma (−96 Elo), koşulsuz ek puan (−12 … −90 Elo).
- **Deneme:** taklit oyun gerçek ekranlara göre düzeltildi (taçlı dam, perde, kırmızı / sarı ışık, noktalar, son hamlenin halkası). 1.0.0 bu oyunların 16'sından 13'ünde kullanıcının gördüğü
  hatalarla takıldı. 1.0.1: 250 oyunda, 4739 hamlede 6 hata; 5'i oyunun ortasında, yiyebilen tek taşım damken açılınca rengi ters sanması, 1'i yanlış kuralla başlayınca okun 5 sn geç düzelmesi.
  Baştan izlenen 32 + ortadan ve düğmeyle 30 oyun APK'nın kendi koduyla hatasız. Rakip oynadıktan ortalama 0,9 sn sonra ok çıkıyor; dört gerçek ekranın dördünde de ok doğru.
- **Görülmeyen, tahmin edilen:** beyaz damın görünüşü, damın kırmızı ışığı, rakip düşünürken oyunun ne çizdiği. Tacın her zaman altın olduğu varsayıldı. Gerçek telefonda 1.0.1 henüz denenmedi.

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
