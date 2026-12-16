# Rapid Quiz Frontend

Rapid Quiz'in Vue 3 web uygulaması. Backend: `rapid-quiz-backend`

## Kurulum

Gereken: Node.js 26 (nvm kullanıyorsan: `nvm install`).

```bash
npm install
cp .env.example .env
npm run dev
```

Uygulama http://localhost:5173 adresinde açılır.

## Kontroller

```bash
npm run lint
npm test
npm run build
```

Tarayıcı testleri (ilk seferde `npx playwright install chromium webkit`):

```bash
npm run test:e2e
```

Testler sahte API kullanır. Çalışan gerçek backend'e karşı denemek için `E2E_REAL_API=1` ekle.
