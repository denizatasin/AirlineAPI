// Filomuzdaki 6 model: görsel, tanıtım yazısı ve teknik veriler.
// "model" alanı veritabanındaki (Admin > Uçaklar) model adıyla aynı olmalı.
// Teknik değerler üreticilerin yayımladığı yaklaşık değerlerdir.
export const FLEET = [
  {
    model: 'B777-300ER',
    name: 'Boeing 777-300ER',
    maker: 'Boeing',
    image: '/images/fleet/b777-300er.jpg',
    short: 'Uzun mesafelerin amiral gemisi: geniş gövde, üç kabin, yüksek menzil.',
    text:
      'Olağanüstü menzili ve geniş gövdesiyle Boeing 777-300ER, filomuzun kıtalar arası uçuşlardaki en güçlü üyesi. ' +
      'Üç kabinli düzeniyle First kabininde 2-2, Business kabininde 2-3-2, Economy kabininde 3-3-3 koltuk dizilimi sunar. ' +
      'Geniş gövdesi sayesinde yolcular uzun uçuşlarda da rahatça hareket edebilir.',
    specs: { range: '13.649 km', wingspan: '64,80 m', length: '73,9 m', height: '18,50 m', speed: '892 km/sa' },
  },
  {
    model: 'B787-9 Dreamliner',
    name: 'Boeing 787-9 Dreamliner',
    maker: 'Boeing',
    image: '/images/fleet/b787-9.jpg',
    short: 'Hafif gövdesi ve verimli motorlarıyla hayallerinize uçun.',
    text:
      'Dreamliner, hafif kompozit gövdesi ve yakıt tasarrufu sağlayan motorlarıyla hem çevreye hem yolcuya daha nazik bir uçuş sunar. ' +
      'Geniş gövdeli düzeniyle First, Business ve Economy kabinlerinde konforlu bir yolculuk sağlar. ' +
      'Uzun menzili sayesinde dünyanın en uzak şehirlerine aktarmasız ulaşmamızı mümkün kılar.',
    specs: { range: '14.010 km', wingspan: '60,1 m', length: '62,8 m', height: '17,0 m', speed: '904 km/sa' },
  },
  {
    model: 'A350-900',
    name: 'Airbus A350-900',
    maker: 'Airbus',
    image: '/images/fleet/a350-900.jpg',
    short: 'Son teknoloji, çevre dostu sessiz motorlar ve üst düzey konfor.',
    text:
      'Airbus A350-900, yeni nesil malzemeleri ve sessiz motorlarıyla uzun mesafe uçuşlarında yeni bir standart belirler. ' +
      'Geniş kabini ve gelişmiş basınçlandırma sistemi sayesinde uzun uçuşlarda bile yolcular daha dinç iner. ' +
      'First, Business ve Economy kabinleriyle her yolcu için uygun bir seçenek sunar.',
    specs: { range: '15.750 km', wingspan: '64,75 m', length: '66,8 m', height: '17,05 m', speed: '904 km/sa' },
  },
  {
    model: 'A330-300',
    name: 'Airbus A330-300',
    maker: 'Airbus',
    image: '/images/fleet/a330-300.jpg',
    short: 'Orta ve uzun mesafelerin güvenilir, geniş gövdeli iş atı.',
    text:
      'Airbus A330-300, orta ve uzun mesafe hatlarımızın güvenilir geniş gövdeli uçağıdır. ' +
      'Kanıtlanmış güvenilirliği ve verimli işletme maliyetiyle yoğun hatlarda tercih ediyoruz. ' +
      'Üç kabinli düzeninde yolcularımıza geniş ve rahat bir uçuş deneyimi sunar.',
    specs: { range: '11.750 km', wingspan: '60,3 m', length: '63,7 m', height: '16,8 m', speed: '870 km/sa' },
  },
  {
    model: 'B737 MAX 8',
    name: 'Boeing 737 MAX 8',
    maker: 'Boeing',
    image: '/images/fleet/b737-max-8.jpg',
    short: 'Yeni nesil motorlarıyla kısa ve orta mesafelerin verimli uçağı.',
    text:
      'Boeing 737 MAX 8, yeni nesil LEAP motorları sayesinde daha az yakıt tüketir ve daha sessiz uçar. ' +
      'Dar gövdeli yapısıyla yurt içi ve Avrupa hatlarımızda sık kalkışlar için idealdir. ' +
      'Business kabininde 2-2, Economy kabininde 3-3 koltuk dizilimi sunar.',
    specs: { range: '6.570 km', wingspan: '35,9 m', length: '39,5 m', height: '12,3 m', speed: '839 km/sa' },
  },
  {
    model: 'A320neo',
    name: 'Airbus A320neo',
    maker: 'Airbus',
    image: '/images/fleet/a320neo.jpg',
    short: 'Yüksek verimli ve düşük emisyonlu, kısa mesafelerin yıldızı.',
    text:
      'Airbus A320neo, kanat uçlarındaki sharklet yapısı ve yeni nesil motorlarıyla yakıt tüketimini ve gürültüyü belirgin şekilde azaltır. ' +
      'Yurt içi hatlarımızın temel taşıdır. ' +
      'Business kabininde 2-2, Economy kabininde 3-3 koltuk dizilimi sunar.',
    specs: { range: '6.300 km', wingspan: '35,8 m', length: '37,6 m', height: '11,8 m', speed: '832 km/sa' },
  },
]

// "Bir bakışta" şeridindeki alanlar (sırayla)
export const SPEC_FIELDS = [
  { key: 'range', label: 'Maksimum menzil', icon: '🌍' },
  { key: 'wingspan', label: 'Kanat açıklığı', icon: '↔' },
  { key: 'length', label: 'Uzunluk', icon: '📏' },
  { key: 'height', label: 'Yerden yükseklik', icon: '↕' },
  { key: 'speed', label: 'Seyir hızı', icon: '➤' },
]
