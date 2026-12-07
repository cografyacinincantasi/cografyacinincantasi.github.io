# 🗺️ Coğrafyacının Çantası — Etkileşimli Harita & Materyal Atölyesi

Ders sunumları, çalışma yaprakları, sınav soruları ve dizgi süreçleri için özelleştirilebilir, vektörel ve yüksek çözünürlüklü coğrafya materyalleri üreten açık kaynaklı web uygulamasıdır.

🌐 **Canlı Site & Ana Sayfa:** [https://cografyacinincantasi.github.io/]
(https://cografyacinincantasi.github.io/)

---

## 🚀 Aktif Araçlar

* **Ana Vitrin (`index.html`):** Tüm etkileşimli harita ve materyal araçlarına tek noktadan erişim sağlayan ana sayfa.
* **Dilsiz Türkiye Haritası Oluşturucu (`dilsizTurkiyeHaritasi.html`):**
  * 81 il seçimi, arama filtresi ve tek tıkla renklendirme.
  * 7 coğrafi bölge sınırı, aktif fay hatları (KAF, DAF, BAF), sıradağlar, akarsu-göl ağı, komşu ülkeler, çevre denizler ve 36°–42° K / 26°–45° D koordinat ağı katmanları.
* **Dilsiz Dünya Haritası Oluşturucu (`dilsizDunyaHaritasi.html`):**
  * Ülke boyama, küçük ada ülkeleri filtresi, tektonik levha sınırları, büyük sıradağ kuşakları, ana akarsular, okyanus etiketleri ve Ekvator–dönence koordinat ağı.

---

## ✨ Ortak Özellikler

* **Adobe Tarzı Renk Seçici:** RGB, HEX ve şeffaf (renksiz) dolgu seçenekleriyle harita zemini, sınırlar, katmanlar ve etiketler için tam renk kontrolü.
* **Metin & Şekil Ekleme:** Özelleştirilebilir punto ve renkte metin, Romen rakamı (I–V), harf/rakam ve geometrik işaretler (dolu/boş daire, üçgen, kare, beşgen, elips, yıldız, konum pini, deprem halkası ve tarihi yer simgesi) ekleyip harita üzerinde sürükleyebilme; çift tıklamayla hızlı silme.
* **Haritayı Kaydet, Aç & Sıfırla:** Harita çalışması aynı tarayıcıda otomatik kaydedilir. **Haritayı Kaydet** düğmesi çalışmanın JSON yedeğini indirir; **Harita Dosyasını Aç** düğmesi bu dosyayı daha sonra geri yükler. **Ekrandaki Haritayı Sıfırla** otomatik kaydı siler ve haritayı ilk açılış görünümüne döndürür. Otomatik kayıt başka tarayıcıya/cihaza aktarılmaz; cihazlar arasında devam etmek için JSON dosyasını kullanın. Üyelik gerekmez.
* **Baskıya & Dizgiye Hazır Çıktı:**
  * **SVG (Vektör):** Adobe Illustrator ve InDesign gibi programlarda katmanlı düzenleme için temiz vektör çıktısı.
  * **PNG / JPEG:** Sınav kağıtları ve sunumlar için 20 cm genişlikte 600 DPI yüksek çözünürlüklü görsel çıktısı.

## Harita Verileri

Harita geometrileri ve akarsu-göl katmanları `assets/data/` altında tutulur; harita ekranlarının çalışması için harici GeoJSON servislerine bağlantı gerekmez.

* Ülke sınırları `datasets/geo-countries` deposunun `68b790223932ff909e68e6e2351381d93c6393d3` sürümünden alınmıştır. MIT lisans metni `assets/data/LICENSE-geo-countries` içindedir.
* Türkiye il sınırları ile Türkiye ve dünya akarsu-göl verileri Natural Earth Vector'ın `ca96624a56bd078437bca8184e78163e5039ad19` sürümünden türetilmiştir. Natural Earth verileri kamu malıdır.

PNG ve JPEG çıktıları 20 cm genişlikte 600 DPI çözünürlük bilgisiyle; SVG çıktıları ise 20 cm fiziksel genişlikte kaydedilir.

