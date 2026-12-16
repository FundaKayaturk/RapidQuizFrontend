# Rapid Quiz Frontend

Vue 3 + TypeScript + Vite + Pinia. Ürün ve UI kuralları: ../RapidQuizBackend/docs/RapidQuiz.md (Bölüm 8 ve 9)

## Komutlar

- npm run dev / build / test / lint / format
- npm run gen:api (../RapidQuizBackend/docs/openapi.yaml dosyasından tipleri üretir)

## Kurallar

- API tipleri elle yazılmaz, src/api/schema.d.ts üretilir.
- Renkler ve boşluklar yalnızca src/styles/tokens.css değişkenlerinden.
- Composition API + `<script setup lang="ts">`.
- Koyu tema varsayılan değil; açık, canlı palet.
- Mobil öncelikli tasarım; dokunma hedefleri en az 48 px.
- v-html kullanılmaz.
