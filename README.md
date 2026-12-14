# EKG Atölyesi / ECG Workshop

**Atlas önizlemesi** · Bu dalda kâğıt şerit, kalp animasyonu ve atlas arayüzü yeniden kuruldu. Aşağıdaki bağlantılar ana yayını açar.

[Ana yayın / Production](https://drberkay.com/) · [English](https://drberkay.com/en/) · [Español](https://drberkay.com/es/)

Eğitim amaçlı, tarayıcıda çalışan açık kaynak EKG simülatörü. Sekiz ritim, 12 derivasyon, eşzamanlı şematik 3B kalp, ritim karşılaştırma, ölçüm, elektrot yerleşimi, alıştırmalar ve sentetik acil vakalar.

**Klinik tanı veya tedavi için kullanılmaz.** Sinyaller sentetiktir. Anatomi ve elektriksel iletim şematiktir; bağımsız klinik doğrulama yapılmamıştır. Vaka düzenleyicisine gerçek hasta bilgisi girmeyin. Dil tercihi ve özel vakalar tarayıcının localStorage alanında kalır.

## Yerel çalıştırma / Local setup

Node.js 20+ (Node 22 recommended). No API key or backend is required.

```sh
npm ci
npm run dev
```

Open http://localhost:8080/. The app supports Turkish, English and Spanish with manual selection. First visits to the root use Turkish for a Turkish browser and English otherwise. Spanish remains available directly at /es/. The editable HTML, CSS and ES modules live under `public/`; the site is designed to be served at the root of a domain.

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run build
```

The build produces `dist/` with versioned JavaScript and CSS for cache-safe static deployment. Serve `dist/` at the domain root. Browser tests use the same built-in local server on port 8080, or set EKG_ORIGIN to an existing test server.

## Features

- Normal sinus rhythm, sinus bradycardia and tachycardia, atrial fibrillation and flutter, PVC, Mobitz I and monomorphic VT.
- Single-lead and 12-lead views, synchronized reference strip, time/amplitude calipers, pause and playback, optional sound.
- Interactive anatomical model, electrode placement, lead atlas, rhythm quizzes, synthetic cases with lab timelines and a local case editor.

## Limitations and licenses

This is an educational, non-clinical simulator, not a medical device. ECG morphology, timing and contraction are simplified. No patient monitoring, real ECG interpretation or individualized treatment recommendations. The bundled model has not received independent clinical validation.

Original application code: MIT. The [new procedural heart](public/models/ATLAS.md) uses author-defined geometry. See [third-party notices](THIRD_PARTY_NOTICES.md) for the archived reference assets. Fonts and Three.js retain their own licenses.

See [DESIGN.md](DESIGN.md) and [WRITING.md](WRITING.md) before making UI or copy changes. Contributions and reproducible bug reports are welcome.

Created by [Berkay / Etherman](https://etherman.org/tr/) · [X](https://x.com/Berkayd48).

## Astra 6.3 · eğitim ve canlı akış

“Canlı akış” sentetik sinyalin son altı saniyesini gösterir. Durdurup iki noktayı işaretleyerek süreyi ve mutlak gerilim farkını okuyabilirsin. “Sabit şerit” ile EKG kâğıdını adım adım incele. Monitör sesi isteğe bağlıdır. Kalp sesi kaydı veya gerçek bir hasta bağlantısı yoktur.

Run npm run dev in a separate terminal and use node tests/monitor.mjs for rendered audio, controls, freezing, focus and chamber checks. The offline onset test excludes device, system and speaker latency. For reproducible screenshots run node tests/capture.cjs http://127.0.0.1:8080/ astra-6.3. The captures use a Turkish locale, reduced motion, lead II and the first R peak at 0.41 seconds.
