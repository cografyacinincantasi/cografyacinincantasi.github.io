# 🗺️ Coğrafyacının Çantası — Etkileşimli Harita & Materyal Atölyesi

Ders sunumları, çalışma yaprakları, sınav soruları ve dizgi süreçleri için özelleştirilebilir, vektörel ve yüksek çözünürlüklü coğrafya materyalleri üreten açık kaynaklı web uygulamasıdır.

🌐 **Canlı Site & Ana Sayfa:** [https://cografyacinincantasi.github.io/]
(https://cografyacinincantasi.github.io/)

---

## 🚀 Aktif Araçlar

* **Ana Vitrin (`index.html`):** Tüm etkileşimli harita ve materyal araçlarına tek noktadan erişim sağlayan ana sayfa.
* **Dilsiz Türkiye Haritası Oluşturucu (`dilsizTurkiyeHaritasi.html`):**
  * 81 il seçimi, arama filtresi ve tek tıkla renklendirme.
  * 7 coğrafi bölge sınırı, şehirler arası karayolları, demiryolları, faal sivil havalimanları, aktif fay hatları (KAF, DAF, BAF), sıradağlar, akarsu-göl ağı, komşu ülkeler, çevre denizler ve 36°–42° K / 26°–45° D koordinat ağı katmanları.
* **Dilsiz Dünya Haritası Oluşturucu (`dilsizDunyaHaritasi.html`):**
  * Ülke boyama, küçük ada ülkeleri filtresi, tektonik levha sınırları, büyük sıradağ kuşakları, ana akarsular, okyanus etiketleri ve Ekvator–dönence koordinat ağı.

---

## ✨ Ortak Özellikler

* **Adobe Tarzı Renk Seçici:** RGB, HEX ve şeffaf (renksiz) dolgu seçenekleriyle harita zemini, sınırlar, katmanlar ve etiketler için tam renk kontrolü.
* **Sınır Kalınlığı:** Türkiye il sınırları ve dünya ülke sınırları için katman panelindeki kaydırıcıyla çizgi kalınlığını 0,25–2,50 aralığında ayarlama.
* **Metin & Şekil Ekleme:** Özelleştirilebilir punto ve renkte metin, Romen rakamı (I–V), harf/rakam ve geometrik işaretler (dolu/boş daire, üçgen, kare, beşgen, elips, yıldız, konum pini, deprem halkası, tarihi yer, termik santral ve rüzgâr türbini simgeleri) ekleyip harita üzerinde sürükleyebilme; çift tıklamayla hızlı silme.
* **Haritayı Aç & Sıfırla:** Harita çalışması aynı tarayıcıda otomatik kaydedilir. **SVG İndir** düğmesi harita çizimini ve proje ayarlarını içeren tek bir dosya indirir; bu dosya hem vektörel düzenleme hem de çalışmaya daha sonra devam etmek için kullanılabilir. **SVG Harita Dosyasını Aç** ile projeyi geri yükleyin. Önceki JSON yedekleri de açılabilir. **Ekrandaki Haritayı Sıfırla** otomatik kaydı siler ve haritayı ilk açılış görünümüne döndürür. Otomatik kayıt başka tarayıcıya/cihaza aktarılmaz; cihazlar arasında devam etmek için SVG dosyasını kullanın. Üyelik gerekmez.
* **Baskıya & Dizgiye Hazır Çıktı:**
  * **SVG (Vektör):** Adobe Illustrator ve InDesign gibi programlarda katmanlı düzenleme için temiz vektör çıktısı.
  * **PNG / JPEG:** Sınav kağıtları ve sunumlar için 20 cm genişlikte 600 DPI yüksek çözünürlüklü görsel çıktısı.
* **Yakınlaştırma ve Alan İndirme:** Fare tekerleğiyle imlecin olduğu noktaya yakınlaştırın, Space tuşunu basılı tutup sürükleyerek haritayı kaydırın. **Yalnızca görünen alanı indir** seçeneği SVG, PNG ve JPEG çıktısını o anki görünüme göre kırpar.

## Harita Verileri

* **Türkiye aktif fay hatları:** GEM Global Active Faults Database'den Türkiye harita alanına kırpılmıştır. Çizgi kalınlıkları veri setindeki tahmini net kayma hızına göre görsel olarak kademelendirilir; bu, tek başına deprem tehlikesi veya fayın bilimsel önem derecesi değildir. Kaynak: [GEMScienceTools/gem-global-active-faults](https://github.com/GEMScienceTools/gem-global-active-faults); lisans: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Bu veri türevi aynı lisans koşullarıyla paylaşılır.

Harita geometrileri ve akarsu-göl katmanları `assets/data/` altında tutulur; harita ekranlarının çalışması için harici GeoJSON servislerine bağlantı gerekmez.

* Ülke sınırları `datasets/geo-countries` deposunun `68b790223932ff909e68e6e2351381d93c6393d3` sürümünden alınmıştır. MIT lisans metni `assets/data/LICENSE-geo-countries` içindedir.
* Türkiye il sınırları ile Türkiye ve dünya akarsu-göl verileri Natural Earth Vector'ın `ca96624a56bd078437bca8184e78163e5039ad19` sürümünden türetilmiştir. Natural Earth verileri kamu malıdır.
* Şehirler arası karayolları, Geofabrik'in [Türkiye OpenStreetMap dökümünden](https://download.geofabrik.de/europe/turkey.html) (10 Aralık 2026 snapshot'ı; motorway, trunk, primary ve secondary sınıfları) alınmış ve harita ölçeğine göre sadeleştirilmiştir; harita ekranında il sınırları dışına taşan kısımlar kırpılır. Kaynak: [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright); lisans: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
* Demiryolu hatları Natural Earth 1:10m kültürel verilerinden (`martynafford/natural-earth-geojson`, `0b9a6ceb0a7032713abd9460ac1e995a9c60cd1e`) Türkiye sınırlarına kırpılmıştır. Natural Earth verileri kamu malıdır.
* Havalimanı noktaları OurAirports (`davidmegginson/ourairports-data`, `c1720553ddbf2cb743b1ddc01b5092f9a0e59a79`) verisinden Türkiye'de scheduled-service kaydı bulunan büyük ve orta ölçekli havalimanları seçilerek oluşturulmuştur. OurAirports verileri kamu malıdır; doğruluk garantisi yoktur.

PNG ve JPEG çıktıları 20 cm genişlikte 600 DPI çözünürlük bilgisiyle; SVG çıktıları ise 20 cm fiziksel genişlikte kaydedilir.

## Arama Motorlarında Görünürlük

Ana sayfa ve harita sayfalarında arama motoru açıklamaları, canonical adresler ve sosyal paylaşım meta etiketleri bulunur. `robots.txt` taramaya izin verir ve `sitemap.xml` yayınlanan üç sayfayı listeler. Bu dosyalar Google'da indekslenmeyi garanti etmez; site yayınlandıktan sonra Google Search Console'da siteyi doğrulayıp `https://cografyacinincantasi.github.io/sitemap.xml` adresini gönderebilirsiniz.

