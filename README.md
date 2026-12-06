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
npm run typecheck     # TypeScript kontrolü
npx expo-doctor       # bağımlılık kontrolü
```

### Klasör yapısı

```
src/
  app/          Ekranlar (expo-router: her dosya bir rota)
    (tabs)/     Alt sekmeler: plan, calories, market, profile
    index.tsx   Karşılama ekranı
    dev.tsx     Bileşen vitrini (yalnız geliştirmede)
  components/   Ortak bileşenler (Button, OptionCard, Chip, ...)
  i18n/         Çeviriler (tr, en)
  theme/        Renkler, boşluklar, yazı stilleri
```

## Lisans

[MIT](LICENSE). Kullanılan kütüphaneler: Expo, React Native, expo-router (MIT),
i18next / react-i18next (MIT), Zustand (MIT), lucide-react-native (ISC).
