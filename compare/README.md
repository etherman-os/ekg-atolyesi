# EKG Atölyesi · Sol 6.2 / Astra 6.3

Sol 6.2 (64bb0e93, 13 Aralık 2026) ve Astra 6.3 (066b2c7f, 14 Aralık 2026) aynı projenin iki sürümüdür. Bunlar bağımsız bir yapay zekâ performans testinin sonuçları değildir. Sol modelinin atfı ve lisansı aşağıdadır.

İki tam sayfa görüntüsü için de Chromium, tr-TR, 1× piksel oranı ve azaltılmış hareket kullanıldı. Pencere boyutları 1440 × 960 ve 390 × 844 piksel. Her iki kayıtta da sentetik normal sinüs ritmi, DII, 72 atım/dk, ilk R tepesi 0,41 sn. Canlı simülatörlerin saatleri bağımsız çalışır. Eğitim amaçlıdır.

Sol 6.2 · BodyParts3D © The Database Center for Life Science, CC BY 4.0 · OrganUI
https://github.com/etherman-os/ekg-atolyesi/blob/64bb0e93f742dd782c33b68f4ce87b8e4143fc80/public/models/ATTRIBUTION.md

## Mac'te çalıştırma

Proje kökünde bir kez npm ci ve npx playwright install chromium komutlarını çalıştır.
Aktif tasarımı açmak için npm run dev ve http://127.0.0.1:8080/ kullan.
Karşılaştırmayı hazırlamak için python3 scripts/comparison.py çalıştır.
python3 -m http.server 8081 --bind 127.0.0.1 --directory test-results/comparison ile başlat.
http://127.0.0.1:8081/karsilastir/ adresinde iki sürüm birlikte açılır.
node tests/compare.cjs http://127.0.0.1:8081/karsilastir/ ile sınayabilirsin.
EKG_ORIGIN=http://127.0.0.1:8081/ node tests/monitor.mjs ses ve şerit kontrollerini çalıştırır.
Yeni bir ekran kaydı için node tests/capture.cjs http://127.0.0.1:8081/ yeni komutunu kullan.
İlk dört PNG sabittir. Canlı Astra penceresi çalışma kopyasındaki kodu kullanır.
