# sam_meal — Yol Haritası

Haftalık yemek planlayan, kalori/protein hedefini tutturan ve market listesini
bütçeye göre çıkaran **açık kaynak (MIT)** bir mobil uygulama.
Ekran görüntüleri `ekran görüntüleri/` klasöründe; akış oradan alındı, tasarım ve
marka (isim, kuş maskotu, görseller) **bize ait ve özgün** olacak.

## Önerilen teknoloji (hepsi MIT / açık lisans)

| Katman | Seçim | Lisans |
|---|---|---|
| Uygulama | React Native + **Expo** (TypeScript) | MIT |
| Ekranlar arası geçiş | expo-router | MIT |
| Yerel veritabanı | expo-sqlite + Drizzle ORM (yalnız kullanıcı verisi) | MIT / Apache-2.0 |
| Durum yönetimi | Zustand | MIT |
| İkonlar | lucide-react-native | ISC (MIT benzeri) |
| Grafik | victory-native veya react-native-svg | MIT |
| Testler | Node yerleşik test aracı (`node --test`) — ek bağımlılık yok | MIT |

Uygulama **önce çevrimdışı** çalışır: sunucu yok, veriler telefonda kalır.
Hesap / aile paylaşımı sonraki bir aşama.

### Veri kaynakları
- **Besin değerleri:** USDA FoodData Central (kamu malı) → Türkçe isimlerle
  kendi `ingredients.json` dosyamız (~2000 malzeme). Barkod için ileride Open Food Facts
  (veri ODbL lisanslı, kodu değil; atıf gerekir).
- **Tarifler:** Kendi yazdığımız ~1000 Türk/dünya tarifi (~20 mutfak, JSON, gram bazlı).
- **Market fiyatları:** BİM/A101 vb. için açık API yok. Başta malzeme başına
  tahmini TL fiyat + kullanıcının düzenleyebildiği fiyat. Sonra opsiyonel
  fiyat güncelleme.

## Ana modüller

1. **Kalori** — Mifflin-St Jeor ile BMR × aktivite katsayısı ± hedef;
   protein = kg × katsayı. Günlük takip (yenildi işareti, kcal/protein halkası, seri).
2. **Yemek** — Tarif veritabanı, haftalık plan üretici, yemek detayı
   (malzeme, gramaj, makro, adımlar), "Bu yemeği değiştir" akışı.
3. **Market** — Plandan otomatik alışveriş listesi (reyon gruplu, işaretlenebilir,
   paylaşılabilir), tahmini tutar ve bütçe kontrolü.

## Adımlar

### Adım 0 — Kurulum ✅
- Expo projesi, TypeScript, klasör yapısı, MIT `LICENSE`, `README`, git.
- Tema: krem zemin, koyu yeşil, turuncu buton (bizim renk paletimiz),
  ortak bileşenler: `Button`, `OptionCard`, `Chip`, `ProgressDots`, `Stepper`.

### Adım 1 — Veri modeli + tohum veriler (devam ediyor, ayrıntılar: DEVAM.md)
- ✅ Malzemeler: 2.014 malzeme, `src/data/types.ts` veri modeli, `npm run build:ingredients`
  ile `src/data/ingredients.json` (besin değeri, reyon, alerjen, diyet etiketleri, tahmini fiyat).
- ✅ Tarif biçimi + doğrulama betiği (`npm run build:recipes`) + 72 pilot tarif (20 mutfak).
  Plan üretici kurulduktan sonra ~1000'e çıkarılır.
- Fiyatlar: esnek `PriceProvider` altyapısı + TÜBİTAK izin başvurusu.
- Saklama (karar): malzeme ve tarifler JSON olarak uygulamaya gömülü; SQLite (expo-sqlite + Drizzle)
  yalnız kullanıcı verisi için: `profile`, `meal_plan`, `planned_meal`, `shopping_item`, `price`.

### Adım 2 — Kalori motoru (saf TypeScript + testler) ✅
- `src/core/calories.ts`, testler `tests/calories.test.ts` (`npm test`).
- BMR, TDEE, hedef kalori, protein alt sınırı, çocuk porsiyon katsayıları.
- Ekrandaki gibi "Formül, açık açık" dökümü üretir.

### Adım 3 — Karşılama + Onboarding (18 adım)
- ✅ Kısa sürüm (4 adım: hedef, beden, aktivite, hedef dökümü) — `src/app/onboarding/`. Kalan adımlar sonra eklenecek.
1 Market seçimi · 2 Hedef · 3 Engeller · 4 Cinsiyet/yaş · 5 Boy/kilo ·
6 Aktivite · 7 Hedefler (hesap dökümü, düzenlenebilir) · 8 Öğünler ·
9 Beslenme tipi / çıkarılanlar · 10 Alerjiler · 11 İstenmeyen malzemeler ·
12 Mutfak tarzı (kaydırmalı kartlar) · 13 Mutfak aletleri · 14 Kişi sayısı ·
15 Günler · 16 Bütçe · 17 Tekrar tercihi · 18 Başlangıç günü
→ "Haftan hazırlanıyor" özet ekranı.

### Adım 4 — Plan üretici (yemek modülünün kalbi)
- Filtre: alerji, diyet, istenmeyen malzeme, mutfak aleti.
- Puanlama: tercih edilen mutfak, süre, fiyat.
- Porsiyon ölçekleme ile her günün kcal aralığına ve protein alt sınırına oturtma.
- Tekrar tercihi (her gün yeni / karışık / toplu pişirme), bütçe sınırı.
- "Haftan oluşturuldu" ekranı: gün gün protein/kcal tablosu.

### Adım 5 — Plan ekranı (Ana sayfa)
- Gün şeridi, "Bugünün öğünleri", yenildi işareti, kcal/protein sayaçları, seri.
- Yemek detayı: makrolar, malzemeler (gram + ev ölçüsü), adımlar,
  "Bu hafta 4 kez" bilgisi.
- "Bu yemeği değiştir": içindeki bir şey / çok uğraştırır / çok pahalı /
  sadece değişiklik / kendim yazayım / bir malzemeyi değiştir.

### Adım 6 — Market ekranı
- Planın tüm malzemelerini toplar, birim çevirir, reyona göre gruplar.
- "Bu hafta yediklerin" ve "Kasada toplam" (paket boyutuna yuvarlanmış) ayrımı.
- Bütçe rozeti, işaretleme, metin olarak paylaşma, g/oz geçişi.

### Adım 7 — Profil + Ayarlar
- Değerleri düzenle, planı yeniden üret, fiyatları düzenle, veriyi sıfırla.

### Adım 8 — Cila ve yayın
- Boş/hata durumları, erişilebilirlik, Türkçe/İngilizce metinler (i18n),
  APK üretimi (EAS Build), GitHub'a yayın.

### Sonraki aşamalar (opsiyonel)
- Hesap + aile kodu ile ortak liste (Supabase — Apache-2.0)
- Barkod okuma (Open Food Facts), gerçek market fiyatları
- Bildirimler, kilo takibi grafiği
