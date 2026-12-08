// Kayıt, profil ve admin yolcu formlarında ortak kullanılan seçenekler

// "Türkiye" yazılışı backend'deki ile birebir aynı olmalı (TC kontrolü buna bakar)
export const TURKEY = 'Türkiye'

export const GENDERS = [
  { value: 'Female', label: 'Kadın' },
  { value: 'Male', label: 'Erkek' },
  { value: 'Other', label: 'Diğer' },
]

const COUNTRIES = [
  'Türkiye',
  'Almanya',
  'ABD',
  'Birleşik Arap Emirlikleri',
  'Birleşik Krallık',
  'Fransa',
  'İtalya',
  'Hollanda',
  'Japonya',
  'Azerbaycan',
  'Bulgaristan',
  'Çin',
  'Hindistan',
  'İspanya',
  'İsviçre',
  'Kanada',
  'Rusya',
  'Suudi Arabistan',
  'Ukrayna',
  'Yunanistan',
  'Diğer',
]

export const NATIONALITIES = COUNTRIES.map((name) => ({ value: name, label: name }))

export function genderLabel(value) {
  return GENDERS.find((g) => g.value === value)?.label ?? '-'
}

// Türk vatandaşı için "TC Kimlik No", yabancılar için "Pasaport No"
export function identityLabel(nationality) {
  return nationality === TURKEY ? 'TC Kimlik No' : nationality ? 'Pasaport No' : 'TC / Pasaport No'
}
