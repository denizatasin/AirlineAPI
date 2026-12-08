// Footer'daki bilgi sayfalarının metinleri.
// Burada yazan her şey sistemin gerçekte yaptığı şeylere dayanır; yapmadığımız bir özellik yazılmaz.
// extra: sayfanın sonunda gösterilecek özel bölüm ('tiers' = üyelik seviyeleri tablosu)
export const INFO_PAGES = {
  checkin: {
    title: 'Check-in nasıl yapılır?',
    intro: 'Online check-in ile havalimanında sıra beklemeden biniş kartını alabilirsin.',
    sections: [
      { h: 'Ne zaman açılır?', p: ['Check-in, uçuşun kalkış saatinden 24 saat önce açılır ve kalkış anında kapanır. Daha erken denersen Biletlerim sayfasında check-in’in ne zaman açılacağı yazar.'] },
      { h: 'Adımlar', list: ['Giriş yap ve “Biletlerim” sayfasını aç.', 'Check-in zamanı gelmiş biletinin yanındaki “Check-in yap” butonuna bas.', 'Bilet “Biniş kartı”na dönüşür. Kapı, biniş saati ve QR kod görünür.', 'İstersen biniş kartını “Yazdır” butonuyla yazdırabilirsin.'] },
      { h: 'Biniş bilgileri', p: ['Biniş, kalkıştan 40 dakika önce başlar. Kapı bilgisi uçuş numarana göre belirlenir.'] },
      { h: 'Check-in sonrası', p: ['Check-in yaptıktan sonra da biletini iptal edebilirsin. İade kuralları “İptal ve iade” sayfasındaki gibidir.'] },
    ],
  },
  cancel: {
    title: 'İptal ve iade',
    intro: 'Henüz kullanmadığın biletleri Biletlerim sayfasından iptal edebilirsin.',
    sections: [
      { h: 'Hangi biletler iptal edilebilir?', p: ['Onaylı (Booked) ve check-in yapılmış biletler iptal edilebilir. Uçuşu tamamlanıp kullanılmış bir bilet iptal edilemez.'] },
      { h: 'İade nasıl yapılır?', list: ['Bilet için bakiyenden ödediğin tutar bakiyene geri yüklenir.', 'Bilette mil kullandıysan o miller hesabına geri eklenir.', 'İade anında yapılır, bekleme süresi yoktur.'] },
      { h: 'Kazanılan miller', p: ['Mil, uçuş tamamlandıktan sonra hesabına eklenir. Uçuşu yapmadığın bir bilet için mil kazanılmaz.'] },
    ],
  },
  payment: {
    title: 'Bakiye ve ödeme',
    intro: 'Deniz Airlines’ta biletler hesabındaki bakiyeyle ödenir.',
    sections: [
      { h: 'Bakiye yükleme', p: ['Üst menüdeki bakiye butonundan bakiye yükleyebilirsin. Tek seferde 1 TL ile 50.000 TL arasında yükleme yapılabilir.'] },
      { h: 'Bilet alırken', list: ['Koltuğunu seçersin, fiyat kabine göre hesaplanır.', 'Tutar bakiyenden düşer. Bakiyen yetmezse bilet alınamaz ve önce bakiye yüklemen istenir.', 'Milin varsa biletin bir kısmını mille ödeyebilirsin (ayrıntılar “Mil kazanma ve harcama” sayfasında).'] },
      { h: 'Önemli not', p: ['Bu site bir öğrenci projesidir. Bakiye yükleme gerçek bir ödeme değildir, hiçbir banka veya kart bilgisi alınmaz.'] },
    ],
  },
  miles: {
    title: 'Mil kazanma ve harcama',
    intro: 'Her uçuşta mil kazanır, sonraki biletlerinde indirim olarak kullanırsın.',
    sections: [
      { h: 'Nasıl kazanılır?', list: ['Kazanılan mil, uçuşun mesafesine göre hesaplanır. Çok kısa uçuşlar da en az 500 mil kazandırır.', 'Kabin sınıfı kazancı artırır: Economy ×1, Business ×1,5, First ×2.', 'Mil, uçuş tamamlanıp bilet kullanıldığında hesabına eklenir. Aynı bilet için iki kez mil verilmez.', 'Üyelik seviyen varsa her uçuşta ayrıca bonus mil kazanırsın (bkz. Üyelik seviyeleri).'] },
      { h: 'Nasıl harcanır?', list: ['Bilet alırken kaydırıcıyla kullanmak istediğin mili seçersin.', '1 mil = 0,10 TL indirim sağlar (1.000 mil = 100 TL).', 'Mil en fazla biletin %50’sini ödeyebilir, kalan kısım bakiyenden düşer.'] },
      { h: 'Takip', p: ['Kazandığın ve harcadığın tüm mil hareketlerini profil sayfandaki “Mil geçmişi” tablosunda görebilirsin.'] },
    ],
  },
  tiers: {
    title: 'Üyelik seviyeleri',
    intro: 'Seviyen, son 12 ayda uçuşlardan kazandığın mile göre belirlenir.',
    sections: [
      { h: 'Nasıl çalışır?', list: ['Seviye için sadece uçuşlardan kazandığın miller sayılır. Mil harcaman seviyeni düşürmez.', 'Seviyeye ulaştığında her uçuşunda uçuş milinin üstüne bonus mil kazanırsın.', 'Son 12 ayın dışında kalan uçuşlar seviye hesabına katılmaz.'] },
    ],
    extra: 'tiers',
  },
  cabins: {
    title: 'Kabinler',
    intro: 'Uçağın modeline göre First, Business ve Economy kabinlerinden istediğini seçebilirsin.',
    sections: [
      { h: 'Economy', p: ['Temel fiyattır. Geniş gövdeli uçaklarda 3-3-3, dar gövdeli uçaklarda 3-3 koltuk dizilimi vardır. Rastgele koltuk atamaları sadece Economy’den yapılır.'] },
      { h: 'Business', p: ['Economy fiyatının 1,5 katıdır. Geniş gövdeli uçaklarda 2-3-2, dar gövdeli uçaklarda 2-2 dizilimiyle uçağın önünde yer alır. Mil kazancı da 1,5 kat artar.'] },
      { h: 'First', p: ['Sadece geniş gövdeli uçaklarda bulunur. Economy fiyatının 2 katıdır ve 2-2 dizilimiyle en ön bölümdedir. Mil kazancı 2 kat artar.'] },
      { h: 'Koltuk seçimi', p: ['Bilet alırken uçağın kabin planı açılır. Dolu koltuklar seçilemez, kabin fiyatı koltuğu seçtiğin anda görünür.'] },
    ],
  },
  contact: {
    title: 'Bize ulaşın',
    intro: 'Sorun ve önerilerin için bize aşağıdaki kanallardan ulaşabilirsin.',
    sections: [
      { h: 'İletişim', list: ['E-posta: destek@denizairlines.example', 'Telefon: +90 (212) 000 00 00', 'Çalışma saatleri: Her gün 08:00 - 22:00'] },
      { h: 'Not', p: ['Bu bilgiler örnektir. Deniz Airlines bir öğrenci projesidir ve gerçek bir müşteri hizmeti yoktur.'] },
      { h: 'Şifreni mi unuttun?', p: ['Giriş sayfasındaki “Şifremi unuttum” bağlantısından kullanıcı adın, e-postan ve TC/pasaport numaranla kendi şifreni sıfırlayabilirsin.'] },
    ],
  },
  about: {
    title: 'Hakkımızda',
    intro: 'Deniz Airlines, İstanbul merkezli kurgusal bir havayolu şirketidir.',
    sections: [
      { h: 'Ağımız', p: ['Tüm uçuşlarımız İstanbul çıkışlı ya da İstanbul varışlıdır. Yurt içi ve yurt dışı şehirlere karşılıklı seferler düzenleriz.'] },
      { h: 'Filomuz', p: ['Filomuz Airbus ve Boeing uçaklarından oluşur. Modelleri ana sayfadaki “Filomuz” bölümünde inceleyebilirsin.'] },
      { h: 'Proje', p: ['Bu site, bir bilgisayar mühendisliği dersi için React ve .NET ile geliştirilen bir öğrenci projesidir. Gerçek bir havayolu şirketi değildir ve gerçek bilet satışı yapılmaz.'] },
    ],
  },
  privacy: {
    title: 'Gizlilik ve kullanım koşulları',
    intro: 'Bu sayfa, sitenin hangi bilgileri neden sakladığını özetler.',
    sections: [
      { h: 'Hangi bilgiler saklanır?', p: ['Kayıt sırasında verdiğin ad, soyad, e-posta, telefon, doğum tarihi, uyruk, cinsiyet ve TC kimlik / pasaport numarası ile biletlerin ve mil hareketlerin saklanır.'] },
      { h: 'Şifren', p: ['Şifren düz yazı olarak saklanmaz, geri döndürülemeyen bir yöntemle (hash) kaydedilir. Hiçbir çalışan şifreni göremez.'] },
      { h: 'Kullanım', p: ['Bilgilerin sadece bilet işlemleri, giriş ve şifre sıfırlama için kullanılır. Üçüncü kişilerle paylaşılmaz.'] },
      { h: 'Öğrenci projesi', p: ['Site eğitim amaçlıdır. Lütfen gerçek kişisel bilgilerini kullanmak zorunda olmadığını unutma.'] },
    ],
  },
}
