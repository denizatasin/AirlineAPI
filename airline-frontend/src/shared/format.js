// Ekranda gösterilen değerleri güzelleştiren yardımcılar

// "08:30:00" -> "08:30"
export function formatTime(time) {
  return time.slice(0, 5)
}

// 1850.5 -> "₺1.850,50"
export function formatPrice(price) {
  return price.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })
}

// 12500 -> "12.500"
export function formatMiles(miles) {
  return miles.toLocaleString('tr-TR')
}

// "2026-10-20" -> "20 Ekim 2026"
export function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Veritabanındaki şehir yazılışı -> ekranda görünen yazılış ("Istanbul" -> "İstanbul")
export function cityLabel(city) {
  if (city === 'Istanbul') return 'İstanbul'
  if (city === 'Izmir') return 'İzmir'
  return city
}