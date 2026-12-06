# Sam Meal

Haftalık yemek planlayan, kalori/protein hedefini tutturan ve market listesini
bütçene göre çıkaran açık kaynak mobil uygulama. **MIT lisanslı.**

- **Yemek:** Tercihlerine, alerjilerine ve mutfak aletlerine göre haftalık plan
- **Kalori:** Mifflin-St Jeor formülüyle hedef; her gün kcal ve protein takibi
- **Market:** Plandan otomatik alışveriş listesi, tahmini tutar, bütçe kontrolü

Yol haritası için [PLAN.md](PLAN.md) dosyasına bak.

## Çalıştırma

```bash
npm install
npx expo start        # QR kodu telefondaki Expo Go ile okut
npx expo start --web  # tarayıcıda aç
```

## Geliştirme

```bash
npm run typecheck          # TypeScript kontrolü (uygulama + betikler/testler)
npm test                   # birim testleri
npx expo lint              # lint
npm run build:ingredients  # data/ingredients/src → src/data/ingredients.json
npm run build:recipes      # data/recipes/src → src/data/recipes.json (doğrulamalı)
npm run find -- domates    # tarif yazarken malzeme kimliği bul
npx expo-doctor            # bağımlılık kontrolü
```

### Klasör yapısı

```
src/
  app/          Ekranlar (expo-router: her dosya bir rota)
    (tabs)/     Alt sekmeler: plan, calories, market, profile
    index.tsx   Karşılama ekranı
    dev.tsx     Bileşen vitrini (yalnız geliştirmede)
  components/   Ortak bileşenler (Button, OptionCard, Chip, ...)
  core/         Uygulama mantığı, arayüzden bağımsız (kalori motoru, ileride plan üretici)
  data/         Veri modeli (types.ts), diyet kuralları, üretilmiş ingredients.json ve recipes.json
  i18n/         Çeviriler (tr, en)
  theme/        Renkler, boşluklar, yazı stilleri
data/
  ingredients/src/  Elle bakılan malzeme listesi (Türkçe ad, reyon, fiyat, etiket düzeltmeleri)
  recipes/src/      Tarif kaynakları (sade metin biçimi, mutfak mutfak)
  usda/             USDA FoodData Central'dan çıkarılmış besin tablosu
scripts/        Veri betikleri (node scripts/x.ts ile çalışır)
tests/          Birim testleri (npm test)
```

Besin değerleri: U.S. Department of Agriculture, FoodData Central (kamu malı, CC0).

## Lisans

[MIT](LICENSE). Kullanılan kütüphaneler: Expo, React Native, expo-router (MIT),
i18next / react-i18next (MIT), Zustand (MIT), lucide-react-native (ISC).
