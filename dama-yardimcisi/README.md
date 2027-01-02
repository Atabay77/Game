# Dama Yardımcısı

**İndir:** [DamaYardimcisi-1.3.0.apk](https://github.com/Atabay77/Game/raw/claude/fervent-ritchie-9os26e/dama-yardimcisi/DamaYardimcisi-1.3.0.apk) (4,7 MB, Android 8 ve üstü, bütün telefonlar). Eskisini silmeden üstüne kurulur; sonra programı açıp yeniden **Başlat**'a bas.
VPN'siz (Türkmenistan): [da.gd/tmdama2](https://da.gd/tmdama2) → GitLab'daki kopya. Yeni sürümden sonra `tools/gitlab_koy.py` çalıştırılınca güncellenir, link değişmez.

Ekrandaki dama, satranç ya da Durak oyununa bakar, sıra sana gelince oynayacağın taşı ve gideceği yeri mavi okla (Durak'ta oynayacağın kartı ya da basacağın düğmeyi mavi şeritle) gösterir.
Bilgisayara (bota) karşı oynarken yardım için yapıldı. İnternet kullanmaz, hiçbir yere bir şey göndermez. İstenirse botla reyting oyunlarını kendisi açıp oynar (Otomatik oyun).

## Kurulum ve kullanım

1. APK'yı kur, aç, **Başlat**'a bas.
2. «Diğer uygulamaların üstünde gösterme» iznini aç, geri dön; ekranı görme iznine «Başlat» de.
   Android 15'te izin düğmesi kapalıysa: Ayarlar → Uygulamalar → Dama Yardımcısı → sağ üst ⋮ → «Kısıtlanmış ayarlara izin ver».
3. Oyunu aç. Sıra sendeyken ok çıkar. Yuvarlak düğme: büyüteç = tahtayı arıyor, üç nokta = rakip oynuyor, ok = hamle ekranda.
   Ok yanlış görünürse yuvarlak düğmeye dokun, baştan bakar. Düğme sürüklenebilir; tahtanın üstüne bırakılırsa kenara kaçar.
4. Gizlemek için boş bir yere çift dokun, ikincisinde parmağını basılı tut (tahtanın yukarısı, aşağısı; Android 13 ve üstünde tahtanın taş konmayan açık kareleri de):
   ok ve düğme kaybolur, hesap durur. Geri getirmek için yine aynısını yap. Taşların durduğu koyu karelerde ve oyunun kendi düğmelerinde olmaz, orada dokunuş oyunundur.
   Başka yollar: ekranın herhangi bir yerine 3 kez hızlı dokun (dokunuşlar oyuna da gider) ya da bildirimde «Göster».
5. Kapatmak için yuvarlak düğmeyi sürükle, altta ortada çıkan X'in içine bırak.
6. Otomatik oyun: ana ekranda «Kendi kendine oynasın»ı aç, «Ekrana dokunma izni»ni ver (erişilebilirlik ayarı), oyunun menüsünü aç ve telefonu bırak.
   «Рейтинговая игра с ботом»a basar, oynar, bitince «В меню» ile dönüp yenisini açar. Yalnız kendi açtığı bot oyununda dokunur, başka oyunda sadece ok gösterir.
   Durdurmak: gizle ya da ana ekranda kapat. Oyun, kendi kendine oynayan hesapları kapatabilir.

Oyun ana ekranda seçilir: **Dama**, **Satranç** ya da **Durak**. Satrançta taşların görünüşü ilk dizilişten öğrenilir: yeni oyun açılınca kendisi öğrenir ve saklar, ya da
yeni başlamış oyunun ekran görüntüsü «Ekran görüntüsünden tanıt» ile seçilir (internet gerekmez). Oyun modları ve otomatik oyun yalnız damadadır; satrançta hep en güçlü hamle gösterilir.
Satranç yardımı da bota karşı oyunlar içindir.

Durak şimdilik tek bir oyunda çalışır: yatay ekranlı, tek bota karşı, 36 kartlı, çevirmesiz. Çıkan ve botun aldığı kartları sayar; bunun için oyun başlamadan açılmalı.
Yuvarlak düğmeye dokunmak ve gizlemek saydıklarını unutturmaz.

Damada oyun modu ana ekranda seçilir, oyun sürerken de değişir: Kazanma, Kombo, Dalga geçme, Kaybeder gibi yapıp kazanma, Büyük kombo.

Kural: «Hepsi 1 kare gider» (taş sadece öne gider ve alır, dam da 1 kare gider; Amerikan / İngiliz daması), aynısı ama taş geriye de alır, ya da «Rus daması».
Oyunda başka kurala uyan bir hamle görülürse program kendisi değiştirir.

## Nasıl çalışır

| Dosya | İş |
|---|---|
| `src/dama/Reader.java` | Ekran karesinde tahtayı bulur, taşları renginden, damı altın tacından okur; oyunun ışıklarına ve perdesine bakar (yer elle verilmez, renkleri kendisi de öğrenir) |
| `src/dama/Tracker.java` | Okunan dizilişlerden kimin ne oynadığını, sıranın kimde olduğunu, damları ve kuralı çıkarır |
| `src/dama/Engine.java`, `Mates.java` | Hamle arama (alfa-beta); aynı belleği kullanan yardımcı iş parçacıkları |
| `src/dama/Gen.java`, `Rules.java` | Kurallar: hızlı üretici ve onu denetleyen yavaş, açık yazım |
| `src/dama/Eval.java` | Konum puanı; tabloları motor kendi kendine oynayarak öğrendi (`veri/*.eval`) |
| `src/dama/Ends.java` | En çok 4 taşlı bütün oyun sonlarının kesin sonucu (`veri/*.ends`) |
| `src/dama/Helper.java`, `Arrow.java` | Hepsini birleştirir, okun yerini hesaplar |
| `src/dama/Style.java` | Oyun modları: motorun bulduğu hamleler arasından moda uyanı seçer |
| `src/dama/Free.java` | Tahtanın çevresinde oyunun düğmesi olmayan boş yerler (basılı tutma orada dinlenir) |
| `src/dama/Auto.java`, `Screens.java` | Otomatik oyun: ne zaman nereye dokunulacağı; menüyü ve bitiş ekranını düğme yazılarından tanıma (`veri/ekran.bin`, `tools/ekran_kalip.py` keser) |
| `src/dama/Photo.java` | Seçilen ekran görüntüsünde hangi oyun var (satranç / dama / tanınmadı) |
| `src/satranc/Pos.java`, `Eval.java`, `Engine.java` | Satranç: kurallar, konum puanı, hamle arama |
| `src/satranc/Eye.java` | Satranç taşlarını ilk dizilişten öğrenir ve okur; şah ile vezirin yarım kalan kalıbını oyun sürerken tamamlar |
| `src/satranc/Coach.java` | Satranç oyununu ekrandan takip eder, sıra sendeyse oku verir |
| `android/` | Program: tek ekran, ekran yakalama servisi, ok, yuvarlak düğme, X, dokunan servis (`Hand`) |
| `src/durak/Look.java` | Durak ekranını okur: el, masa (eğik masa kuşbakışına çevrilir), deste, koz, düğme (kalıplar `veri/durak.bin`) |
| `src/durak/Game.java` | Kim saldırıyor, hangi kart kimde, hangisi çıktı (kart sayma) |
| `src/durak/Brain.java`, `World.java` | Bilinmeyen kartları binlerce kez dağıtıp hamle ağacı büyütür; deste bitince kesin hesap |
| `src/durak/Seat.java` | Hepsini birleştirir, işaretin yerini verir |

`src/dama` Android'e bağlı değildir; aynı kod bilgisayarda da çalışır ve orada denenir.

## Derleme ve denemeler

`build.sh` başında gerekenler yazar (Google SDK'sı gerekmez). İmza anahtarı depoda yoktur; yeni sürüm eskisinin üstüne
kurulsun diye aynı anahtarla imzalanmalıdır (sertifika SHA-256: `0d5391e4…d8fb`).

- `tools/dama/GenTest` kuralları bilinen hamle sayılarıyla ve 1.200.000 rastgele konumda karşılaştırır.
- `tools/dama/ReadTest` tek ekran görüntüsünü okur, `tools/dama/GameSim` gerçek görüntüden kesilmiş taşlarla animasyonlu oyunlar oynatır:
  `java -Dveri=veri -cp … dama.GameSim <ekran.png> <us|rus: oyunun kuralı> <oyun sayısı> <us|rus: programın başladığı kural> [karelerin klasörü]`. Ayarlar: `-Dseed=n`,
  `-Donly=n -Dtrace=true` (tek oyunun izi), `-Dhata=<ad>` (takılınca resim), `-Dorta=true` (hep oyunun ortasından başla), `-Dkombo=n` (bir hamlede en az n taş alınabilen yerden başla),
  `-Dagain=n` (düğmeye sık bas), `-Dbutton=true` (düğme tahtada başlasın), `-Dveil=<renk>`, `-Dskin=true` (başka renkler), `-Dyan=n` (n iş parçacığı da arkada hesap yapsın; oyunlar o zaman her seferinde aynı olmaz), `-Ddam=<klasör>` (dam resimleri: `dam0.png`, `dam1.png`; yoksa çizilir).
- `tools/ui/EkranResmi` programın ekranlarını çizer, `tools/ui/ServisDenemesi` ekran yakalama servisini baştan sona çalıştırır (Robolectric).
- `tools/dama/Lab` motorları karşılaştırır ve öğrenme oyunları üretir, `Train` puan tablolarını, `EndsBuild` oyun sonu tablolarını yapar.
- `tools/dama/Feda` taş verince ne olduğunu sayar: rakip bir hamlede kaç taş alabiliyor, geri alınıyor mu.
- `tools/satranc`: `Dene perft` kuralları bilinen hamle sayılarıyla karşılaştırır, `Ekran` taklit satranç ekranlarında okumayı, `Oyun` animasyonlu bütün oyunları, `Foto` resimdeki oyunu tanımayı dener;
  `Kiyas` motoru gücü sınırlanmış Stockfish'le oynatır (yalnız ölçmek için, programda yoktur).
- `tools/durak`: `Takip` oyun kaydının karelerini baştan sona izler, `Oyun` ekran okumasını taklit ederek bütün oyunlarda takibi ve saymayı, `Mac` kazanma oranını dener (rakip: zayif, orta, cimri, sert, iyi, sayan, motor:<tur>).
- `tools/gitlab_koy.py` son APK'yı VPN'siz indirme için GitLab'a koyar (botun sunucusunda çalışır; anahtar orada durur, depoda yoktur).

## Çalışma günlüğü

**02.01.2027 — 1.3.0** (kullanıcı: «bu dama iyi, Durak için kart sayma gibi yapabilir misin», «aşırı güçlü, %90-95 kazanma oranı istiyorum», «en düşük bot bu, daha güçlüleri var»)
- **Durak** ana ekranda üçüncü oyun. Kullanıcının kaydındaki oyun: 2 kişi, 36 kart, çevirmesiz, yatay ekran. İşaret kartın altındaki, okumanın bakmadığı şeride çizilir; yuvarlak düğme kartların üstünde durmaz.
- **Motor:** botun eline ve desteye bilinenlere uygun rastgele dağıtım, tek ortak hamle ağacı (ISMCTS), 8 kart ve altında oyun sonu atılmaz, hesaplanır. Ağaçta bot yarı yarıya «sade oyuncu» gibi oynatılır: sade botlara karşı %78'den %90'a çıkardı.
  Denenip alınmayan: botun oynadığından elini tahmin etme (kazanç 0), çok sayıda küçük ağaç (fark yok).
- **Kazanma oranı** (karar başına 20.000 deneme, 150-200 oyun; telefonda süre 1 sn): rastgele bot %100, hep bastıran %96, kozunu saklayan %93, en küçük kartı oynayan %87-89, aklı başında %89, kart sayıp sonunu kusursuz oynayan %72-75 (kalanların %3-5'i beraberlik).
  Kıyas: bütün kartları gören biri aynı botlara karşı %95, sonuncuya karşı %85 kazanıyor; Durak'ta şansın payı bu. Oyunun güçlü botlarının nasıl oynadığı bilinmiyor.
- **Denemeler:** 145 saniyelik kayıt baştan sona doğru izlendi. Taklit: 750 x 3 oyun, 100.000 karar, hata 1; APK koduyla 360 x 3 oyunda 1 (ortasından izlenen oyunda botun kart sayısı bilinmediği için). Servis denemesi gerçek kayıt kareleriyle, kendi işaretimiz ekrandayken okuma değişmiyor.
  Yalnız bir oyunun kaydı var; oyunun bitiş ekranı ve yeni oyunun dağıtılışı görülmedi.
- İkinci video (DURAK3D) internette gerçek kişilerle, ortaya çip konarak oynanan oyun: ona yardım eklenmedi.
- Eski denemeler (dama 80 konum, 6 servis; satranç 24 oyun) aynı sonuçla geçti.

**02.01.2027 — 1.2.0** (kullanıcı: «başka bu tarz oyunlar için sadece oyun kutusunun ekranının fotoğrafını yükleme yapsak ve onu algılayıp onu da anlasa», «şah-mat modunu da aynı şekilde ekle»)
- **Satranç:** yeni motor (bit tahtası, alfa-beta). Kurallar 6 bilinen konumda 42 milyon hamleyle aynı sayıyı verdi. Hamle başına 0,1 sn ile, Elo'su sınırlanmış Stockfish 16'ya (0,05 sn) karşı: 1800 → %95 (20 oyun), 2200 → %91 (17), 2600 → %71 (12).
- **Görünüş öğrenme:** hangi oyun olduğu bilinmeden, ilk dizilişte hangi karede hangi taşın durduğu belli olduğundan taşların resmi oradan kesilir; internet ve yapay zekâ gerekmez. Aynı taşın açık ve koyu karedeki hali karşılaştırılıp zemin ayıklanır.
- **Takip:** hamle 0,18 sn değişmeden durunca kabul edilir; arada kaçan hamle, tahtanın çevrilmesi, oyunun ortasından başlama (boyalı kareden sıra kimde anlaşılır), rok, geçerken alma, terfi var. Ortadan başlayınca şah ve kale yerindeyse rok hakkı var sayılır, yanlış olabilir.
- **Ekran görüntüsünden tanıtma:** ana ekranda «Oyun» kartı. Dama görüntüsü oyunun ortasından da tanınır.
- Deneme: 3 yazı tipinden taşlar, 6 tahta, 4 taş rengi, damar / gölge / harf karışımı taklit ekranlar. 48 görünüşte 36.864 karede yanlış 0; son haliyle 64 oyunda takılma 0, yanlış ok 0; fotoğraftan öğrenerek 42 oyunda da 0. Önceki turlarda bulunan takılmalar (titreyen tahta yeri, okun örttüğü kare,
  yarım vezir kalıbı, iki açıklamaya uyan ekran) düzeltildi. Gerçek dama ekranları «dama» sayıldı, satranç sayılmadı. Servis denemesi: fotoğraf → ok → 20 yarım hamle → damaya dönüş; eski 6 servis ve 2 ekran denemesi geçti, damada 80 konumda 1.1.0 ile aynı hamleler.
- **Gerçek bir satranç uygulamasının ekranıyla denenmedi** (elimizde görüntü yok). Eğik / üç boyutlu tahtalar okunmaz.

**02.01.2027 — 1.1.0** (kullanıcı: «X sürüklemeye başladığı anda çıksın», «çift tıklayıp basılı tutunca gizlesin, aynısıyla geri gelsin», «kendi kendine oynasın, bitince menüye dönüp bota karşı reyting oyunu açsın», «1 taş veriyor, karşı taraf 2-3 alıyor: bunu bilerek mi yapıyor», «kombo modunda çalışsın her zaman»)
- **X** düğme sürüklenmeye başlayınca hemen çıkar (basılı tutunca da çıkar). **Gizleme:** dokun + 0,4 sn içinde yeniden dokunup 0,4 sn basılı tut; tek başına basılı tutmak artık bir şey yapmaz.
- **Otomatik oyun** (`Auto`, `Screens`, `Hand`): erişilebilirlik servisi yalnız dokunur, ekran içeriğini okuma izni istemez. Hamle olmazsa 2,5 sn sonra yineler, 4 denemede olmazsa baştan bakar, sonunda durur ve söyler. Oynarken ekran kararmaz, yuvarlak düğmede yeşil nokta durur.
  Yenilgi ve beraberlik ekranı görülmedi; orada da «В меню» düğmesi olduğu varsayıldı. Menüden sonra araya başka ekran girerse 1 dakika sonra söyler.
- **Taş verme denetimi** (`Feda`): kendi kuralında motorun görmediği alma yok (26.000 hamlede 0; yavaş kural koduyla karşılaştırıldı). Kombo, orta rakip: 1 taş oyun başına ~3,7 kez veriliyor, %93'ü geri alınıyor;
  rakibin birden 2 taş alabildiği hamle 6 oyunda 1, yarıdan çoğunda karşılığı alınıyor, kalanlar kazanılmış oyunlarda.
- **Bulunan açık:** program yalnız iki kural biliyordu. Oyun «taş geriye de alır ama dam 1 kare gider» türündense, beklenmeyen 2-3'lü alma ihtimali oyun başına 1,4 kez çıkıyor: kullanıcının anlattığına uyuyor. Elimizdeki ekran görüntüleri oyunun hangi kuralda olduğunu göstermiyor.
  **Üçüncü kural eklendi** (`Gen.BACK`): kendi puan tablosu (3 tur kendi kendine oynama: Amerikan tablosuna göre +90, +54, +23 Elo; 4. tur +4, alınmadı) ve oyun sonu tablosu. Rakip geriye alınca ya da oyunun ışıkları gösterince program kendisi geçer; ilk kez olduğunda o taşlar gitmiş olabilir.
  Bu kuralda orta rakibe karşı Kazanma %96, Kombo %92, güçlüye karşı Kombo %52; kayıp 0 (kalanı beraberlik).
- Varsayılan mod **Kombo** (güncelleyende de bir kez Kombo olur, sonra seçim saklanır).
- Deneme (APK'nın kendi koduyla): iki eski kuralda 80 konumda 1.0.6 ile aynı hamleler; servis 6 test (yeni: gerçek menü ve bitiş görüntüsüyle iki oyunu kendisi oynar, tutmayan dokunuşu yineler, kendi açmadığı oyuna dokunmaz), ekran 2 test, dört gerçek ekranda ok doğru.
  Taklit oyunlar: doğru ya da yakın kuralla başlayınca 40 oyunda hata yok; «Rus» seçiliyken üçüncü kuraldaki 20 oyunda 2 takılma (düğmeye dokununca düzelir). Gerçek telefonda otomatik oyun henüz denenmedi.

**28.12.2026 — 1.0.6** (kullanıcı: «oyun modları ekle: kazanma, combo, dalga geçme, kaybeder gibi yapıp kazanma», «kaybetse bile 5-6 kombo yapmaya çalışan mod», «at falan olan türü de ekle»)
- Ana ekranda **Oyun modu** kartı; seçim saklanır, program çalışırken değişince ok yeniden hesaplanır (`Style.java`). «Kazanma» 1.0.5'in aynısı (80 konumda aynı seçimler).
- **Kombo:** birden çok taş alan hamleye ek puan + rakibin akla yakın cevaplarından sonra çok taş alınabilen yere oynama; en iyi hamleden en çok 35 puan (üçte bir taş) aşağı inebilir.
- **Dalga geçme:** 3 taş kadar öndeyken bitirmez, taş vermeden bütün taşlarını dam yapar; üstünlüğü yarının altına düşürmez.
- **Kaybeder gibi:** konumu dengedeyken ya da öndeyken karşılıksız bir taş verir; bir kez geride kalınca kazanmaya oynar. Baştan koşulsuz taş vermek denendi, bırakıldı: kazanma %72–80'e düşüyor.
- **Büyük kombo:** 3 ve daha çok taşa büyük ek puan (3: 400, 4: 1600, 5: 3600), kaybetme pahasına. Daha çok göze almak (−300, −400) kombo sayısını artırmadı, yalnız kaybettirdi.
  5-6'lı alma bu kuralda neredeyse yok: düz taş geriye alamadığı için en çok 3 taş alır, fazlası dam ister. Rus damasında seyrek (249 oyunda bir 5'li, bir 6'lı).
- Orta rakibe karşı (h=5, sap=30, 100 bin düğüm; 80–170 oyun):

  | mod | kazanma | kayıp | not |
  |---|---|---|---|
  | Kazanma | %99 | 0 | 3'lü alma olan oyun %6 |
  | Kombo | %100 | 0 | 2'li alma oyun başına 0,9 → 1,4; 3'lü olan oyun %17 |
  | Dalga geçme | %99 | 0 | oyun 41 → 59 hamle, en çok dam 2,3 → 3,6 |
  | Kaybeder gibi | %96 | 0 | oyunların %36'sında gerçekten geride kalıyor |
  | Büyük kombo | %83 | 0 | 3'lü alma olan oyun %43 |

  Güçlü rakibe karşı (h=8, sap=8, 30 bin düğüm) modlar kazandırmaz: Kazanma %62, Kombo %46, Kaybeder gibi ~%40 kazanma (kalanı beraberlik, kayıp %1–2). Rus damasında orta rakibe karşı Kazanma %90, Kombo %92, Dalga %87, Kaybeder gibi %80.
- Deneme (APK'nın kendi koduyla): 28 taklit telefon oyunu, 978 hamle, hata yok; servis 5 test (yeni: mod değişimi), ekran 2 test, dört gerçek ekranda ok doğru. Gerçek telefonda henüz denenmedi.
  Yeni testin yakaladığı hata: ekran 6 saniyeden uzun değişmemişken mod değişince ok yenilenmiyordu.
- «At olan tür» satranç diye anlaşıldı; taşların görünüşü için oyunun satranç ekranının resmi bekleniyor.

**28.12.2026 — 1.0.5** (kullanıcı: «bazen boş yere taş veriyor, damayı da verdi, taş vermeden kazanmaya odaklansın», «ekranın herhangi bir yerine basılı tutunca gizlensin, geri gelsin, sadece düğmeye değil», «düğmeye basılı tutunca altta ortada X çıksın, içine sürükleyince kapansın»)
- **Neden boşa taş veriyordu:** en çok 4 taşlı oyun sonlarının sonucu kesin biliniyor ve orada kazanç 299 taş gibi sayılıyordu. Zaten kazanılmış 5–8 taşlı oyunda motor o tabloya bir an önce ulaşmak için taş, bazen dam veriyordu.
  Ayrıca çok öndeyken bir taş eksilince puan neredeyse hiç düşmüyordu, tablodaki beraberlikte de verilen taş hesaba girmiyordu.
- **Çözüm (`Engine.thrift = 15`):** verilip geri alınmayan her taşın bedeli var; önde oldukça bedel büyüyor, taş vererek ulaşılan kesin kazanç en çok 2,5 taş sayılıyor. Taş verip daha fazlasını almak (kombo) serbest.
  Oyun 12'şer hamle ilerlemezse (alma ya da düz taş hamlesi yoksa) bedel kalkar, kazanmak için taş da verilebilir.
- **Ölçüm.** «Boşa verme» = taş vermeyen bir hamle varken verilen ve 6 hamle içinde geri alınmayan taş; 100 oyundaki sayısı (parantezde dam):

  | taklit rakip | 1.0.4 | 1.0.5 |
  |---|---|---|
  | orta (5 derinlik, sık hata; hamle başına 100 bin konum) | 5,9 (1,6), 305 oyun | 0,7 (0), 274 oyun: 271 kazanç, 3 beraberlik |
  | güçlü (8 derinlik, az hata; 30 bin konum, aynı açılışlar) | 7,7 (1,6), kazanma %57, 378 oyun | 4,6 (1,0), kazanma %61, 390 oyun |

  Güçlü rakibe karşı kalanların çoğu zaten geride olunan, her hamlenin bir şey kaybettirdiği yerlerden; önde, eşit ve kazanılmış konumlarda 22 → 5, dam 5 → 0.
  Bedeli: tam kendi gücündeki rakibe (1.0.4) karşı 1068 oyunda +277 =461 −330 (yaklaşık −17 Elo, ±16); Rus damasında 1236 oyunda fark yok (−5 Elo, ±12).
  Denenip bırakılanlar: daha büyük bedel (40 ve 60: kendi gücündeki rakibe karşı −24 ve −15 Elo), puan birden düşünce bir kat uzun düşünmek (fark yok).
- **Her yere basılı tutma:** Android başka programın üstünde parmağın basılı kaldığını bildirmez; dokunuşu alan bir pencere de onu oyuna geri veremez. Bu yüzden görünmez pencereler yalnız dokunmanın oyuna gerekmediği yerlerde durur
  ve sadece ekranda tahta varken: tahtanın yukarısı (oyuncu kartları), aşağısında en büyük üç boş yer (görüntüden bulunur, `Free.java`; geri alma, ipucu, ifade ve gezinme düğmelerine değmez) ve Android 13'ten beri tahtanın taş konmayan kareleri
  (`setTouchableRegion`; koyu kareler oyuna kalır, telefon bunu ayırmazsa bu pencere kendini kaldırır). 0,6 sn basılı tutmak gizler, yine basılı tutmak geri getirir. Çabuk dokunuş ya da kaydırmada pencereler 3 sn çekilir: altta bir şey varsa ikinci dokunuş ona gider.
- **X ile kapatma:** `CloseView`. Düğme başka yere bırakılırsa orada kalır; X'te bırakılırsa program kapanır, düğmenin kayıtlı yeri değişmez.
- **Renkler:** az taş kalmışken baştan bakınca (düğmeye dokununca, gizleyip geri getirince) son oynayan taşın ışığı yanlış yorumlanıp renkler ters dönebiliyordu (yaklaşık 90 taklit oyunda 1). Renkler dolu tahtadan ya da bir düz taşın yürümesinden belli olduysa artık yeniden tartışılmıyor.
- **Deneme (APK'nın kendi koduyla):** bedel kapalıyken motor 1.0.4 ile aynı (80 konum); 28 taklit oyunda, 791 hamlede hata yok, rakip oynadıktan ortalama 0,9 sn sonra ok; dört gerçek ekranda ok doğru.
  Servis denemesi: beş yerin her birinde gizleme ve geri getirme, oyunun düğmelerine ve taş karelerine değmeme, başka programa geçince pencerelerin kalkması, X'in içine ve dışına bırakma. Basılı tutma ve X telefonda henüz denenmedi.

**28.12.2026 — 1.0.4** (kullanıcı: «basılı tutunca kayboldu ama tekrar ekrana basılı tutunca çıkmadı», «bunun daha akıllı olduğuna emin misiniz»)
- **Basılı tutunca geri gelir:** gizliyken düğmenin yerinde görünmez bir pencere basılı tutmayı dinler. Gözle bulunamayacağı için düğmeden her yana biraz geniştir (50 → 80 dp), ama tahtanın üstüne taşmaz.
  Gizlenince ekranda ne yapılacağı yazar («Gizlendi. Geri getirmek için aynı yere basılı tut.»); oraya kısa dokununca da söyler. Üç hızlı dokunuş ve bildirimdeki «Göster» duruyor.
  Ekranın her yerinde basılı tutma olmuyor: Android parmağın başka programın üstünde basılı kaldığını bildirmez; bütün ekranı kaplayan görünmez bir pencere ise oyunun kendi düğmelerini ve taşları tutardı.
- **1.0.3 gerçekten daha güçlü mü:** evet. Bu kez hesap miktarı taklit edilmedi: APK'daki düzenle (3 yardımcı iş parçacığı, rakip düşünürken arkada hesap) gerçek saatle 1.0.2'ye karşı 44 oyun: +21 =14 −9.
  Önceki 44 oyunla birlikte +37 =37 −14 (yaklaşık +93 Elo; rastlantı olma ihtimali binde birin altında). Yenilmez değil: kendi gücündeki rakiple çok oyun berabere biter, bazısı kaybedilir.
- **Motor değişmedi.** Deneme (APK'nın kendi koduyla): 80 konumda 1.0.3 ile aynı sonuç; 28 taklit oyunda, 836 hamlede hata yok; dört gerçek ekranda ok doğru.
  Servis denemesi: aynı yere basılı tutunca geri geliyor, kısa dokununca gizli kalıyor, dinlenen yer tahtanın altında bitiyor. Gizlemenin telefonda çalıştığını kullanıcı gördü; yeni geri getirme telefonda henüz denenmedi.

**28.12.2026 — 1.0.3** (kullanıcı: «daha da akıllandıramaz mıyız», «basılı tutunca gizlensin ve yardım etmesin, sonra geri gelsin», «da.gd'ye bağlayalım, VPN'siz insin»)
- **Daha güçlü motor, ok aynı hızda** (düşünme yine 0,6 sn):
  - Dört çekirdek birlikte arıyor (`Mates.java`, ortak bellek): 21 derinliğe 2,1 kat hızlı iniyor (30 konum, 4 çekirdekli bilgisayar). 32 bit telefonda kapalı.
  - Ok çıktıktan sonra ve rakip düşünürken bir çekirdek rakibin cevabını arkada hesaplıyor (en çok 6 sn; ekranda tahta yokken ve gizliyken durur).
  - Motor gereksiz taş değiştirmiyor (`keep = 3`, tahtadaki her taş için 0,03 taş): kazanılamayan oyunların çoğu dengede geçip taşlar bitince berabere kalıyordu.
- **Kazanç.** Güçlü taklit rakip = her hamleye 8 derinlikte bakan, puanlarda küçük yanlış yapan aynı motor. Hesap miktarı telefona göre: 1.0.2 hamle başına 200 bin konum, 1.0.3 420 bin + arkada 1 milyon.
  - 1.0.2 düzeni 296 oyunun %88'ini, 1.0.3 düzeni 100 oyunun %98'ini kazandı; ikisi de hiç kaybetmedi. Birbirlerine karşı 44 oyunda yeni +16 =23 −5 (yaklaşık +90 Elo).
  - Yalnız `keep = 3`, hamle başına 30 bin konumla: %69 (1064 oyun) → %72 (686 oyun); Rus damasında %47 (650) → %59 (562). Denk rakibe karşı fark yok: −4 Elo (438 oyun), Rus daması −3 (552 oyun).
  - Denenip bırakılanlar: `keep` 5 (denk rakibe karşı −41 Elo), 10 ve 20 (kazanma %56 ve %33'e düştü), daha büyük bellek (fark yok), yardımcıların bir adım derinden başlaması (yalnız %7 hız).
- **Gizleme:** düğmeye basılı tutunca ok ve düğme kaybolur, hesap durur. Android başka programın üstünde parmağın basılı kaldığını bildirmez, yalnız dokunulduğunu bildirir (`ACTION_OUTSIDE`);
  bu yüzden geri getirme «basılı tut» değil, ekranın herhangi bir yerine 0,7 sn içinde 3 dokunuş. Yedek yol: bildirimdeki «Göster».
- **VPN'siz indirme:** `tools/gitlab_koy.py` ve da.gd/tmdama2. (da.gd/tmdama da aynı yere kayıtlı ama yönlendirmiyor: açmadan önce boş mu diye sorulmuştu, site «yok» cevabını hatırlıyor.)
  Betik yönetici (root) olmadan çalıştırılınca yanlışlıkla «başka sunucu» diyordu; artık `sudo` istiyor.
- **Deneme (APK'nın kendi koduyla):** arkada hesap kapalıyken motor 1.0.2 ile aynı (80 konum); 28 taklit oyunda, 823 hamlede hata yok, rakip oynadıktan ortalama 0,9 sn sonra ok; dört gerçek ekranda ok doğru;
  gizleme, geri getirme ve gizliyken hesabın durması servis denemesinde. GitLab'a kondu; da.gd/tmdama2'den inen dosya aynı (SHA-256), VPN dosyaları değişmedi. Gerçek telefonda henüz denenmedi.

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
