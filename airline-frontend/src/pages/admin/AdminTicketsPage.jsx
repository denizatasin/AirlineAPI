import { useEffect, useState } from 'react'
import { authFetch, readError } from '../../shared/api'
import SeatMap from '../../components/SeatMap'
import { priceOfSeat } from '../../shared/seats'
import { cityLabel, formatDate, formatPrice, formatTime } from '../../shared/format'

const PAGE_SIZE = 50 // tabloda bir seferde gösterilecek bilet sayısı

// API'deki bilet durumları: yazı + API'nin beklediği sayı (TicketStatus enum'u)
const STATUSES = [
  { name: 'Booked', text: 'Onaylandı', code: 0 },
  { name: 'CheckedIn', text: 'Check-in yapıldı', code: 1 },
  { name: 'Cancelled', text: 'İptal edildi', code: 2 },
  { name: 'Used', text: 'Kullanıldı', code: 3 },
]

function flightMoment(flight) {
  return new Date(`${flight.date}T${flight.departureTime}`)
}

// Admin için: tüm biletleri listeler; durum değiştirir, yeni bilet ekler, bilet siler
function AdminTicketsPage() {
  const [tickets, setTickets] = useState([])
  const [passengers, setPassengers] = useState([])
  const [flights, setFlights] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null) // { type, text }
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('') // '' = hepsi
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [now] = useState(() => new Date())

  // Yeni bilet formu
  const [formOpen, setFormOpen] = useState(false)
  const [formPassengerId, setFormPassengerId] = useState('')
  const [formFlightId, setFormFlightId] = useState('')
  const [formPrice, setFormPrice] = useState('')
  const [formSeat, setFormSeat] = useState('') // boşsa rastgele atanır
  const [formSeatMap, setFormSeatMap] = useState(null) // seçilen uçuşun koltuk haritası
  const [seatReloadKey, setSeatReloadKey] = useState(0)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const [ticketResponse, passengerResponse, flightResponse] = await Promise.all([
          authFetch('/api/Tickets'),
          authFetch('/api/Passengers'),
          fetch('/api/Flights'),
        ])
        if (!ticketResponse.ok) {
          setError(await readError(ticketResponse))
          return
        }
        const ticketData = await ticketResponse.json()
        ticketData.sort((a, b) => flightMoment(b.flight) - flightMoment(a.flight))
        setTickets(ticketData)
        if (passengerResponse.ok) setPassengers(await passengerResponse.json())
        if (flightResponse.ok) setFlights(await flightResponse.json())
        setError('')
      } catch {
        setError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [reloadKey])

  // Formda bir uçuş seçilince onun koltuk haritasını yükle
  useEffect(() => {
    if (!formFlightId) return
    let cancelled = false

    async function loadSeatMap() {
      try {
        const response = await fetch(`/api/Flights/${formFlightId}/seats`)
        if (response.ok && !cancelled) setFormSeatMap(await response.json())
      } catch {
        // harita yüklenmezse koltuk rastgele atanır
      }
    }

    loadSeatMap()
    return () => {
      cancelled = true
    }
  }, [formFlightId, seatReloadKey])

  // Bilet alınabilecek uçuşlar: kalkışı geçmemiş olanlar (yakın tarihli en üstte)
  const bookableFlights = flights
    .filter((f) => flightMoment(f) >= now)
    .sort((a, b) => flightMoment(a) - flightMoment(b))

  function openForm() {
    setFormPassengerId('')
    setFormFlightId('')
    setFormPrice('')
    setFormSeat('')
    setFormSeatMap(null)
    setFormError('')
    setFormOpen(true)
  }

  // Uçuş seçilince fiyat kutusu otomatik o uçuşun fiyatıyla dolar
  function handleFlightChange(value) {
    setFormFlightId(value)
    setFormSeat('')
    setFormSeatMap(null)
    const flight = flights.find((f) => String(f.id) === value)
    setFormPrice(flight ? String(flight.price) : '')
  }

  // Koltuk seçilince ödenen tutar o koltuğun sınıfına göre otomatik dolar
  function handleSeatSelect(seat) {
    setFormSeat(seat)
    if (formSeatMap) setFormPrice(String(priceOfSeat(formSeatMap, seat)))
  }

  async function handleCreate(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setNotice(null)

    try {
      const response = await authFetch('/api/Tickets', {
        method: 'POST',
        body: JSON.stringify({
          passengerId: Number(formPassengerId),
          flightId: Number(formFlightId),
          pricePaid: Number(formPrice),
          ...(formSeat ? { seatNumber: formSeat } : {}),
        }),
      })
      if (!response.ok) {
        setFormError(await readError(response))
        setFormSeat('')
        setSeatReloadKey((k) => k + 1) // koltuk başkasına gitmiş olabilir
        return
      }
      const created = await response.json()
      setFormOpen(false)
      setNotice({
        type: 'success',
        text: `Bilet eklendi: ${created.ticketNumber}` + (created.seatNumber ? ` · Koltuk: ${created.seatNumber}` : ''),
      })
      setReloadKey((k) => k + 1)
    } catch {
      setFormError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(ticket, statusName) {
    const status = STATUSES.find((s) => s.name === statusName)
    setNotice(null)
    try {
      const response = await authFetch(`/api/Tickets/${ticket.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: status.code }),
      })
      if (!response.ok) {
        setNotice({ type: 'error', text: await readError(response) })
        return
      }
      setTickets((current) =>
        current.map((t) => (t.id === ticket.id ? { ...t, status: statusName } : t)),
      )
      setNotice({ type: 'success', text: `${ticket.ticketNumber} durumu: ${status.text}` })
    } catch {
      setNotice({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    }
  }

  async function handleDelete(ticket) {
    const question =
      `${ticket.ticketNumber} numaralı bilet (${ticket.passenger.firstName} ${ticket.passenger.lastName}, ` +
      `${ticket.flight.flightNumber}) kalıcı olarak silinsin mi?`
    if (!window.confirm(question)) return

    setNotice(null)
    try {
      const response = await authFetch(`/api/Tickets/${ticket.id}`, { method: 'DELETE' })
      if (!response.ok) {
        setNotice({ type: 'error', text: await readError(response) })
        return
      }
      setNotice({ type: 'success', text: 'Bilet silindi.' })
      setReloadKey((k) => k + 1)
    } catch {
      setNotice({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    }
  }

  const term = search.trim().toLowerCase()
  const filtered = tickets
    .filter((t) => !statusFilter || t.status === statusFilter)
    .filter((t) =>
      `${t.ticketNumber} ${t.passenger.firstName} ${t.passenger.lastName} ${t.flight.flightNumber}`
        .toLowerCase()
        .includes(term),
    )
  const shown = filtered.slice(0, visibleCount)

  return (
    <>
      <h1>Tüm Biletler</h1>
      <p className="hint">
        Durumu listeden değiştirebilir, bir yolcu adına bilet ekleyebilir veya bileti silebilirsin.
      </p>

      {notice && <div className={`message ${notice.type}`}>{notice.text}</div>}
      {loading && <div className="message">Yükleniyor...</div>}
      {error && <div className="message error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="crud-toolbar">
            <button className="small" onClick={openForm}>
              + Yeni Bilet
            </button>
          </div>

          {formOpen && (
            <div className="crud-form">
              <h2>Yolcu adına bilet ekle</h2>
              {formError && <div className="message error">{formError}</div>}
              <form onSubmit={handleCreate}>
                <div className="crud-fields">
                  <label>
                    Yolcu
                    <select
                      value={formPassengerId}
                      onChange={(e) => setFormPassengerId(e.target.value)}
                      required
                    >
                      <option value="">Seçiniz</option>
                      {passengers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.firstName} {p.lastName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Uçuş
                    <select
                      value={formFlightId}
                      onChange={(e) => handleFlightChange(e.target.value)}
                      required
                    >
                      <option value="">Seçiniz</option>
                      {bookableFlights.map((f) => (
                        <option key={f.id} value={f.id}>
                          {formatDate(f.date)} {formatTime(f.departureTime)} · {f.flightNumber} ·{' '}
                          {cityLabel(f.departure)} → {cityLabel(f.arrival)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ödenen tutar (₺)
                    <input
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      required
                    />
                  </label>
                </div>
                {formSeatMap && (
                  <>
                    <p className="hint seat-hint">
                      {formSeat
                        ? `Seçili koltuk: ${formSeat}`
                        : 'Koltuk seçmezsen rastgele bir boş koltuk atanır.'}{' '}
                      ({formSeatMap.availableSeats} boş koltuk)
                    </p>
                    <div className="seat-scroll">
                      <SeatMap seatMap={formSeatMap} selectedSeat={formSeat} onSelect={handleSeatSelect} />
                    </div>
                  </>
                )}
                <div className="crud-buttons">
                  <button type="submit" disabled={saving}>
                    {saving ? 'Kaydediliyor...' : 'Bileti Ekle'}
                  </button>
                  <button type="button" className="small danger" onClick={() => setFormOpen(false)}>
                    Vazgeç
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="filters">
            <input
              placeholder="Ara: bilet no, yolcu veya uçuş no"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
            >
              <option value="">Tüm durumlar</option>
              {STATUSES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.text}
                </option>
              ))}
            </select>
          </div>

          <p className="count">
            {filtered.length} bilet bulundu
            {filtered.length > shown.length && `, ilk ${shown.length} tanesi gösteriliyor`}
          </p>

          {filtered.length === 0 ? (
            <div className="message">Gösterilecek bilet yok.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bilet No</th>
                    <th>Yolcu</th>
                    <th>Uçuş</th>
                    <th>Tarih</th>
                    <th>Koltuk</th>
                    <th>Fiyat</th>
                    <th>Durum</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t) => (
                    <tr key={t.id}>
                      <td>{t.ticketNumber}</td>
                      <td>
                        {t.passenger.firstName} {t.passenger.lastName}
                      </td>
                      <td>
                        {t.flight.flightNumber} · {cityLabel(t.flight.departure)} →{' '}
                        {cityLabel(t.flight.arrival)}
                      </td>
                      <td>
                        {formatDate(t.flight.date)} {formatTime(t.flight.departureTime)}
                      </td>
                      <td>{t.seatNumber ?? '-'}</td>
                      <td className="price">{formatPrice(t.pricePaid)}</td>
                      <td>
                        <select
                          className="status-select"
                          value={t.status}
                          onChange={(e) => handleStatusChange(t, e.target.value)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.text}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="small danger" onClick={() => handleDelete(t)}>
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > shown.length && (
            <button className="more" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
              Daha fazla göster
            </button>
          )}
        </>
      )}
    </>
  )
}

export default AdminTicketsPage
