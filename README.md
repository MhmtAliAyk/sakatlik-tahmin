# Nilüfer Spor Kulübü: Sakatlık Riski Paneli

Basketbol takımının sağlık ekibi için antrenman yükünden sakatlık riski tahmin eden ders projesi. Kulüp ve kişiler hayalidir, veriler yapaydır.

## Özellikler

* Oyuncu başına risk yüzdesi, uyarı eşiği ve riskin nedeni
* Tek tek veya toplu veri ekleme
* Güvenilirlik sınaması ve etik bölümü

## Dosyalar

* `index.html`: sayfa yapısı
* `style.css`: görünüm ve mobil uyum
* `app.js`: yapay veri, lojistik regresyon ve arayüz

## İstem geçmişi (10 aşama)

1. Projenin tanımı: müşteri, sorun, üç istek, gizlilik kısıtı, örnek veri ve etik sorusu (özet)
2. Baştaki ders uyarısını kaldır; tarayıcı ve mobil için uygun tasarım yap (özet)
3. Haftalık dakika ne demek tam olarak anlaşılmıyor
4. Örneği kaldır. Uyarı eşiğinin mantığını da tam olarak anlaşılmıyor.
5. Model sekmesinin amacını anlaşılmıyor
6. Uyarı sayısı ile güvenilirlik sayıları neden farklı? (özet)
7. Güvenilirlik sekmesini baştan tasarla.
8. Aynı tasarımı kullanarak önceki uyarı sistemine geri dön
9. Etik sekmesinin tasarımını daha simetrik hale getir
10. Etik açıklamaları anlaşılmıyor; dakikaların kimlikle ne ilgisi olduğunu açıkla? (özet)

## Kod denetimi notları

* Girişler hem HTML (`required`, `min`, `max`, `pattern`) hem JavaScript (`addRow`) ile denetlenir.
* Kod biçimi denetlendiği için isim kabul edilmez; reddedilen içerik ekrana yazılmaz.
* Gizli anahtar, sunucu ve veri saklama yoktur.
* Uyarı eşiği 5-70 arasında tutulur.
* Eksikler: giriş koruması yok, veri yapay, gerçek hayatta doğrulanmadı.

## Yapay zekâ kullanım beyanı

Kod, arayüz, metinler ve commit planı Anthropic'in Claude asistanının desteğiyle hazırlandı. İstekleri ben verdim, sonuçları inceleyip değişiklik istedim ve adımları GitHub'a ben uyguladım.

