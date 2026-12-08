// Koltuk haritasıyla ilgili küçük yardımcılar.
// seatMap: GET /api/Flights/{id}/seats cevabı (her kabinin kendi "price" değeri var)

// Seçilen koltuğun fiyatı. Koltuk seçilmediyse (rastgele) Economy fiyatı.
export function priceOfSeat(seatMap, seat) {
  if (!seatMap) return 0
  if (seat) {
    const cabin = seatMap.cabins.find((c) => c.rows.some((r) => r.seats.includes(seat)))
    if (cabin) return cabin.price
  }
  const economy = seatMap.cabins.find((c) => c.name === 'Economy')
  return economy ? economy.price : seatMap.basePrice
}

// Koltuğun hangi kabinde olduğu ("First", "Business", "Economy")
export function cabinOfSeat(seatMap, seat) {
  const cabin = seatMap.cabins.find((c) => c.rows.some((r) => r.seats.includes(seat)))
  return cabin ? cabin.name : ''
}

// Bu koltukta uçulursa kazanılacak mil (koltuk seçilmediyse Economy)
export function milesOfSeat(seatMap, seat) {
  if (!seatMap) return 0
  const cabin =
    (seat && seatMap.cabins.find((c) => c.rows.some((r) => r.seats.includes(seat)))) ||
    seatMap.cabins.find((c) => c.name === 'Economy')
  return cabin ? cabin.miles : 0
}

// Bir bilette en fazla kaç mil kullanılabilir (backend ile aynı kural: fiyatın %50'si, 100 mil = 10 ₺).
// Kaydırıcı rahat olsun diye 100'ün katlarına yuvarlanır.
export function maxUsableMiles(price, miles) {
  const byPrice = Math.floor(price * 5)
  return Math.floor(Math.min(miles, byPrice) / 100) * 100
}
