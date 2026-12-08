import { useEffect, useState } from 'react'
import HomeSections from '../../components/HomeSections'
import RouteCard from '../../components/RouteCard'
import SeatPickerModal from '../../components/SeatPickerModal'
import { cityLabel, formatDate, formatMiles, formatPrice, formatTime } from '../../shared/format'

// Tüm uçuşlar İstanbul çıkışlı ya da İstanbul varışlı
const HUB = 'Istanbul'

// Uçuşun kalkış anı (tarih + saat)
function departureMoment(flight) {
  return new Date(`${flight.date}T${flight.departureTime}`)
}

// Date -> "2026-11-15" (tarih kutusunun kullandığı biçim, bilgisayarın yerel saatine göre)
function toDateInputValue(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// user: giriş yapmış kullanıcı (yoksa null)
// balance: yolcunun bakiyesi, miles: mil puanı, onBalanceChange: bakiye değişince bakiyeyi yenileyen fonksiyon
// onTopUp: bakiye yükleme penceresini açar
// onViewTickets: "Biletlerim'e git" butonuna basılınca çalışacak fonksiyon
function SearchFlightsPage({ user, balance, miles, tier, onBalanceChange, onTopUp, onViewTickets }) {
  const [destinations, setDestinations] = useState([])
  const [flights, setFlights] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [from, setFrom] = useState(HUB) // Nereden kutusu
  const [to, setTo] = useState('') // Nereye kutusu
  const [date, setDate] = useState('') // Tarih kutusu (boşsa tüm tarihler)
  const [searched, setSearched] = useState(null) // yapılan son arama: { from, to, date }
  const [searchError, setSearchError] = useState('')

  const [buyFlight, setBuyFlight] = useState(null) // koltuk seçilen (bilet alınacak) uçuş
  const [result, setResult] = useState(null) // bilet alma sonucu: { type, text }
  const [now] = useState(() => new Date()) // sayfa açıldığı an (geçmiş uçuşları elemek için)

  // Sayfa açılınca şehirleri ve uçuşları yükle
  useEffect(() => {
    async function loadData() {
      try {
        const [destResponse, flightResponse] = await Promise.all([
          fetch('/api/Destinations'),
          fetch('/api/Flights'),
        ])
        if (!destResponse.ok || !flightResponse.ok) {
          throw new Error('Sunucu hatası')
        }
        setDestinations(await destResponse.json())
        setFlights(await flightResponse.json())
      } catch {
        setLoadError('Veriler alınamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Kutulardaki şehir listesi: İstanbul + hedef şehirler (alfabetik)
  const cities = [...new Set([HUB, ...destinations.map((d) => d.city)])].sort((a, b) =>
    a.localeCompare(b, 'tr'),
  )

  // İstanbul dışında bir şehir seçilince diğer kutu otomatik İstanbul olur
  function handleFromChange(value) {
    setFrom(value)
    if (value !== '' && value !== HUB) setTo(HUB)
    else if (value === HUB && to === HUB) setTo('')
  }

  function handleToChange(value) {
    setTo(value)
    if (value !== '' && value !== HUB) setFrom(HUB)
    else if (value === HUB && from === HUB) setFrom('')
  }

  function handleSwap() {
    setFrom(to)
    setTo(from)
  }

  // Popüler rotalar kartına tıklanınca: İstanbul -> o şehir araması hemen yapılır
  function handleQuickSearch(city) {
    setFrom(HUB)
    setTo(city)
    setDate('')
    setSearchError('')
    setResult(null)
    setSearched({ from: HUB, to: city, date: '' })
  }

  // Arama sonuçlarından popüler rotalar ekranına dön
  function handleBackToRoutes() {
    setSearched(null)
    setResult(null)
  }

  function handleSearch(event) {
    event.preventDefault()
    setResult(null)

    if (!from || !to) {
      setSearchError('Lütfen nereden ve nereye gideceğini seç.')
      return
    }
    setSearchError('')
    setSearched({ from, to, date })
  }

  // Koltuk seçme penceresinde bilet alınınca
  function handlePurchased(ticket) {
    setBuyFlight(null)
    onBalanceChange() // satın alma bakiyeden düştü, yeni bakiyeyi oku
    setResult({
      type: 'success',
      text:
        `Bilet alındı! Bilet numaran: ${ticket.ticketNumber}` +
        (ticket.seatNumber ? ` · Koltuğun: ${ticket.seatNumber}` : '') +
        (ticket.milesUsed > 0 ? ` · ${formatMiles(ticket.milesUsed)} mil kullanıldı` : ''),
    })
  }

  const isPassenger = user?.role === 'Passenger'

  // Aranan güzergâhtaki, kalkışı geçmemiş uçuşlar (tarih ve saate göre sıralı)
  const results = searched
    ? flights
        .filter((f) => f.departure === searched.from && f.arrival === searched.to)
        .filter((f) => !searched.date || f.date === searched.date)
        .filter((f) => departureMoment(f) >= now)
        .sort((a, b) => departureMoment(a) - departureMoment(b))
    : []

  // "Popüler rotalar": İstanbul'dan kalkan, henüz kalkmamış uçuşlara göre şehir başına özet
  const routeStats = {}
  for (const f of flights) {
    if (f.departure !== HUB || departureMoment(f) < now) continue
    const stat = routeStats[f.arrival] ?? { city: f.arrival, count: 0, minPrice: f.price }
    stat.count += 1
    stat.minPrice = Math.min(stat.minPrice, f.price)
    routeStats[f.arrival] = stat
  }
  const popularRoutes = Object.values(routeStats)
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, 'tr'))
    .slice(0, 8)

  return (
    <>
      <section className="hero">
        <h1>Nereye gitmek istersin?</h1>

        <form className="search-form" onSubmit={handleSearch}>
          <label>
            Nereden
            <select value={from} onChange={(e) => handleFromChange(e.target.value)}>
              <option value="">Seçiniz</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {cityLabel(city)}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="swap" onClick={handleSwap} title="Yerlerini değiştir">
            ⇄
          </button>

          <label>
            Nereye
            <select value={to} onChange={(e) => handleToChange(e.target.value)}>
              <option value="">Seçiniz</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {cityLabel(city)}
                </option>
              ))}
            </select>
          </label>

          <div className="date-field">
            <label>
              Tarih (isteğe bağlı)
              <input
                type="date"
                value={date}
                min={toDateInputValue(now)}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            {date && (
              <button type="button" className="clear-date" onClick={() => setDate('')}>
                Tarihi temizle
              </button>
            )}
          </div>

          <button type="submit" className="search-button" disabled={loading}>
            Uçuş Ara
          </button>
        </form>

        <p className="hero-hint">
          Tüm uçuşlarımız İstanbul çıkışlı ya da İstanbul varışlıdır. Bir şehir
          seçtiğinde diğer kutu otomatik İstanbul olur.
        </p>
      </section>

      {!loading && !loadError && !searched && popularRoutes.length > 0 && (
        <div id="routes">
          <h2>Popüler rotalar</h2>
          <div className="route-cards">
            {popularRoutes.map((route, index) => (
                <RouteCard
                    key={route.city}
                    route={route}
                    tone={index % 6}
                    onClick={() => handleQuickSearch(route.city)}
                />
            ))}
          </div>
        </div>
      )}

      {!loading && !loadError && !searched && <HomeSections />}

      {loading && <div className="message">Yükleniyor...</div>}
      {loadError && <div className="message error">{loadError}</div>}
      {searchError && <div className="message error">{searchError}</div>}

      {searched && !user && (
        <div className="message">Bilet almak için önce giriş yapmalısın.</div>
      )}

      {result && (
        <div className={`message ${result.type}`}>
          {result.text}
          {result.type === 'success' && (
            <>
              {' '}
              <button className="inline-link" onClick={onViewTickets}>
                Biletlerim’e git
              </button>
            </>
          )}
        </div>
      )}

      {searched && (
        <>
          <button className="back-link" onClick={handleBackToRoutes}>
            ← Popüler rotalara dön
          </button>

          <h2>
            {cityLabel(searched.from)} → {cityLabel(searched.to)} uçuşları
            {searched.date && ` · ${formatDate(searched.date)}`}
          </h2>

          {results.length === 0 ? (
            <div className="message">
              {searched.date
                ? 'Bu güzergâhta seçtiğin tarihte uçuş bulunamadı. Tarihi değiştirmeyi veya temizlemeyi dene.'
                : 'Bu güzergâh için planlanmış uçuş bulunamadı.'}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th>Uçuş No</th>
                    <th>Saat</th>
                    <th>Uçak</th>
                    <th>Fiyat (Economy)</th>
                    <th>Koltuk</th>
                    {isPassenger && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {results.map((f) => (
                    <tr key={f.id}>
                      <td>{formatDate(f.date)}</td>
                      <td>{f.flightNumber}</td>
                      <td>
                        {formatTime(f.departureTime)} - {formatTime(f.arrivalTime)}
                      </td>
                      <td>{f.aircraftModel}</td>
                      <td className="price">{formatPrice(f.price)}</td>
                      <td>
                        {f.availableSeats === 0 ? (
                          <span className="seats-badge full">Dolu</span>
                        ) : (
                          <span className={`seats-badge${f.availableSeats <= 10 ? ' low' : ''}`}>
                            {f.availableSeats} boş
                          </span>
                        )}
                      </td>
                      {isPassenger && (
                        <td>
                          <button
                            className="small"
                            disabled={f.availableSeats === 0}
                            onClick={() => setBuyFlight(f)}
                          >
                            Bilet Al
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {buyFlight && (
        <SeatPickerModal
          balance={balance}
          miles={miles}
          tier={tier}
          onTopUp={onTopUp}
          flight={buyFlight}
          user={user}
          onClose={() => setBuyFlight(null)}
          onPurchased={handlePurchased}
        />
      )}
    </>
  )
}

export default SearchFlightsPage