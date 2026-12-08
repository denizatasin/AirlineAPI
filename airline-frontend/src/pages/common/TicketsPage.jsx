import { useEffect, useState } from 'react'
import { authFetch, readError } from '../../shared/api'
import QrCode from '../../components/QrCode'
import { cityLabel, formatDate, formatMiles, formatPrice, formatTime } from '../../shared/format'

// API'den gelen durum -> ekranda görünen yazı ve renk sınıfı
const STATUS = {
  Booked: { text: 'Onaylandı', css: 'booked' },
  CheckedIn: { text: 'Check-in yapıldı', css: 'checkedin' },
  Cancelled: { text: 'İptal edildi', css: 'cancelled' },
  Used: { text: 'Kullanıldı', css: 'used' },
}

function statusInfo(status) {
  return STATUS[status] ?? { text: status, css: 'used' }
}

// Sadece onaylı / check-in yapılmış biletler iptal edilebilir
function canCancel(ticket) {
  return ticket.status === 'Booked' || ticket.status === 'CheckedIn'
}

// Check-in: uçuştan 24 saat önce açılır, kalkışta kapanır (backend ile aynı kural)
function canCheckIn(ticket, now) {
  if (ticket.status !== 'Booked') return false
  const departure = departureOf(ticket)
  return now < departure && now >= new Date(ticket.checkInOpensAt).getTime()
}

// Kalkış zamanı (milisaniye)
function departureOf(ticket) {
  return new Date(`${ticket.flight.date}T${ticket.flight.departureTime}`).getTime()
}

// Bileti 3 gruptan birine koyar: yaklaşan uçuş, geçmiş uçuş, iptal edilmiş
function groupOf(ticket, now) {
  if (ticket.status === 'Cancelled') return 'cancelled'
  if (ticket.status === 'Used' || departureOf(ticket) < now) return 'past'
  return 'upcoming'
}

const GROUP_ORDER = { upcoming: 0, past: 1, cancelled: 2 }

const SORT_OPTIONS = [
  { value: 'upcoming', label: 'Yaklaşan uçuşlar önce' },
  { value: 'newest', label: 'Uçuş tarihi: en yeni önce' },
  { value: 'oldest', label: 'Uçuş tarihi: en eski önce' },
]

const FILTERS = [
  { value: 'all', label: 'Tümü' },
  { value: 'upcoming', label: 'Yaklaşan' },
  { value: 'past', label: 'Geçmiş' },
  { value: 'cancelled', label: 'İptal' },
]

// Listeyi seçilen filtreye göre süzer ve seçilen sıraya dizer
function arrangeTickets(tickets, sort, filter, now) {
  const list = filter === 'all' ? [...tickets] : tickets.filter((t) => groupOf(t, now) === filter)
  list.sort((a, b) => {
    if (sort === 'newest') return departureOf(b) - departureOf(a)
    if (sort === 'oldest') return departureOf(a) - departureOf(b)
    // "Yaklaşan önce": önce yaklaşanlar (en yakın en üstte), sonra geçmişler ve iptaller (en yeni en üstte)
    const groupA = groupOf(a, now)
    const groupB = groupOf(b, now)
    if (groupA !== groupB) return GROUP_ORDER[groupA] - GROUP_ORDER[groupB]
    return groupA === 'upcoming' ? departureOf(a) - departureOf(b) : departureOf(b) - departureOf(a)
  })
  return list
}

// user: giriş yapmış kullanıcı. Admin hepsini tablo olarak, yolcu kendi biletlerini kart olarak görür.
function TicketsPage({ user, onBalanceChange }) {
  const isAdmin = user?.role === 'Admin'

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState(null) // { type, text }
  const [cancellingId, setCancellingId] = useState(null)
  const [checkingInId, setCheckingInId] = useState(null)
  const [printId, setPrintId] = useState(null) // şu an yazdırılan bilet
  const [sort, setSort] = useState('upcoming') // sıralama seçimi
  const [filter, setFilter] = useState('all') // durum filtresi
  const [now] = useState(() => Date.now()) // "yaklaşan" ile "geçmiş" ayrımı için sayfa açıldığı an

  useEffect(() => {
    async function loadTickets() {
      try {
        const response = await authFetch('/api/Tickets')
        if (!response.ok) {
          setLoadError(await readError(response))
          return
        }
        setTickets(await response.json())
      } catch {
        setLoadError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadTickets()
  }, [])

  async function handleCancel(ticket) {
    const question =
      `${ticket.flight.flightNumber} ${cityLabel(ticket.flight.departure)} → ` +
      `${cityLabel(ticket.flight.arrival)} biletini iptal etmek istiyor musun?`
    if (!window.confirm(question)) return

    setCancellingId(ticket.id)
    setMessage(null)
    try {
      // TicketStatus.Cancelled = 2
      const response = await authFetch(`/api/Tickets/${ticket.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 2 }),
      })
      if (!response.ok) {
        setMessage({ type: 'error', text: await readError(response) })
        return
      }
      setTickets((current) =>
        current.map((t) => (t.id === ticket.id ? { ...t, status: 'Cancelled' } : t)),
      )
      if (ticket.paidFromBalance) {
        onBalanceChange?.() // ücret bakiyeye iade edildi
        const cash = ticket.pricePaid - ticket.milesUsed * 0.1
        setMessage({
          type: 'success',
          text:
            `Bilet iptal edildi, ${formatPrice(cash)} bakiyene` +
            (ticket.milesUsed > 0 ? ` ve ${formatMiles(ticket.milesUsed)} mil hesabına` : '') +
            ' iade edildi.',
        })
      } else {
        setMessage({ type: 'success', text: 'Bilet iptal edildi.' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    } finally {
      setCancellingId(null)
    }
  }

  async function handleCheckIn(ticket) {
    setCheckingInId(ticket.id)
    setMessage(null)
    try {
      const response = await authFetch(`/api/Tickets/${ticket.id}/check-in`, { method: 'POST' })
      if (!response.ok) {
        setMessage({ type: 'error', text: await readError(response) })
        return
      }
      const updated = await response.json()
      setTickets((current) => current.map((t) => (t.id === ticket.id ? updated : t)))
      setMessage({ type: 'success', text: 'Check-in tamamlandı! Biniş kartın hazır, yazdırabilirsin.' })
    } catch {
      setMessage({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    } finally {
      setCheckingInId(null)
    }
  }

  // Sadece bu bileti yazdır: diğer her şey yazdırmada gizlenir (CSS: body.printing-one)
  function handlePrint(ticket) {
    setPrintId(ticket.id)
    document.body.classList.add('printing-one')
    setTimeout(() => {
      window.print()
      document.body.classList.remove('printing-one')
      setPrintId(null)
    }, 100)
  }

  const title = isAdmin ? 'Tüm Biletler' : 'Biletlerim'
  const visibleTickets = arrangeTickets(tickets, sort, filter, now)

  return (
    <>
      <h2>{title}</h2>

      {loading && <div className="message">Yükleniyor...</div>}
      {loadError && <div className="message error">{loadError}</div>}
      {message && <div className={`message ${message.type}`}>{message.text}</div>}

      {!loading && !loadError && tickets.length === 0 && (
        <div className="message">
          {isAdmin
            ? 'Henüz hiç bilet alınmamış.'
            : 'Henüz biletin yok. “Uçuş Ara” sayfasından bir uçuş seçip bilet alabilirsin.'}
        </div>
      )}

      {/* Admin: tablo */}
      {isAdmin && tickets.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bilet No</th>
                <th>Yolcu</th>
                <th>Uçuş</th>
                <th>Tarih</th>
                <th>Saat</th>
                <th>Fiyat</th>
                <th>Durum</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td>{t.ticketNumber}</td>
                  <td>
                    {t.passenger.firstName} {t.passenger.lastName}
                  </td>
                  <td>
                    {t.flight.flightNumber} · {cityLabel(t.flight.departure)} →{' '}
                    {cityLabel(t.flight.arrival)}
                  </td>
                  <td>{formatDate(t.flight.date)}</td>
                  <td>{formatTime(t.flight.departureTime)}</td>
                  <td className="price">{formatPrice(t.pricePaid)}</td>
                  <td>
                    <span className={`status-badge ${statusInfo(t.status).css}`}>
                      {statusInfo(t.status).text}
                    </span>
                  </td>
                  <td>
                    {canCancel(t) && (
                      <button
                        className="small"
                        disabled={cancellingId === t.id}
                        onClick={() => handleCancel(t)}
                      >
                        {cancellingId === t.id ? 'İptal ediliyor...' : 'İptal Et'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Yolcu: sıralama ve filtre */}
      {!isAdmin && tickets.length > 0 && (
        <div className="ticket-toolbar no-print">
          <div className="filter-chips">
            {FILTERS.map((f) => {
              const count =
                f.value === 'all'
                  ? tickets.length
                  : tickets.filter((t) => groupOf(t, now) === f.value).length
              return (
                <button
                  key={f.value}
                  type="button"
                  className={`chip${filter === f.value ? ' active' : ''}`}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label} ({count})
                </button>
              )
            })}
          </div>
          <label className="sort-select">
            Sırala
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!isAdmin && tickets.length > 0 && visibleTickets.length === 0 && (
        <div className="message">Bu filtreye uyan bilet yok.</div>
      )}

      {/* Yolcu: biniş kartları */}
      {!isAdmin && visibleTickets.length > 0 && (
        <div className="ticket-list">
          {visibleTickets.map((t) => {
            const info = statusInfo(t.status)
            const f = t.flight
            return (
              <article
                key={t.id}
                className={`ticket-card ${info.css}${printId === t.id ? ' print-target' : ''}`}
              >
                <div className="ticket-main">
                  <div className="ticket-brand">{t.status === 'CheckedIn' ? 'BİNİŞ KARTI' : 'BİLET'}</div>

                  <div className="ticket-route">
                    <div className="ticket-city">
                      <span className="ticket-label">Kalkış</span>
                      <strong>{cityLabel(f.departure)}</strong>
                      <span className="ticket-time">{formatTime(f.departureTime)}</span>
                    </div>
                    <div className="ticket-plane">✈</div>
                    <div className="ticket-city">
                      <span className="ticket-label">Varış</span>
                      <strong>{cityLabel(f.arrival)}</strong>
                      <span className="ticket-time">{formatTime(f.arrivalTime)}</span>
                    </div>
                  </div>

                  <div className="ticket-details">
                    <div>
                      <span className="ticket-label">Yolcu</span>
                      {t.passenger.firstName} {t.passenger.lastName}
                    </div>
                    <div>
                      <span className="ticket-label">Uçuş</span>
                      {f.flightNumber}
                    </div>
                    <div>
                      <span className="ticket-label">Tarih</span>
                      {formatDate(f.date)}
                    </div>
                    <div>
                      <span className="ticket-label">Koltuk</span>
                      <strong className="ticket-seat">{t.seatNumber ?? '-'}</strong>
                    </div>
                    {t.cabin && (
                      <div>
                        <span className="ticket-label">Kabin</span>
                        {t.cabin}
                      </div>
                    )}
                  </div>

                  {t.status === 'CheckedIn' && (
                    <div className="ticket-boarding">
                      <div>
                        <span className="ticket-label">Kapı</span>
                        <strong>{t.gate}</strong>
                      </div>
                      <div>
                        <span className="ticket-label">Biniş saati</span>
                        <strong>{formatTime(t.boardingTime)}</strong>
                      </div>
                    </div>
                  )}
                  {t.status === 'Booked' && !canCheckIn(t, now) && departureOf(t) > now && (
                    <div className="ticket-checkin-info">
                      Check-in {formatDate(t.checkInOpensAt.slice(0, 10))}{' '}
                      {t.checkInOpensAt.slice(11, 16)} saatinde açılır
                    </div>
                  )}
                </div>

                <div className="ticket-stub">
                  <span className={`status-badge ${info.css}`}>{info.text}</span>
                  <div>
                    <span className="ticket-label">Bilet No</span>
                    <span className="ticket-number">{t.ticketNumber}</span>
                  </div>
                  <div>
                    <span className="ticket-label">Ödenen</span>
                    <span className="ticket-price">{formatPrice(t.pricePaid)}</span>
                    {t.milesUsed > 0 && (
                      <span className="ticket-miles">
                        ✈ {formatMiles(t.milesUsed)} mil kullanıldı (−{formatPrice(t.milesUsed * 0.1)})
                      </span>
                    )}
                  </div>
                  {t.status === 'CheckedIn' ? (
                    <QrCode
                      text={`${t.ticketNumber}|${f.flightNumber}|${f.date}|${t.seatNumber}|${t.passenger.firstName} ${t.passenger.lastName}`}
                    />
                  ) : (
                    <div className="ticket-barcode" aria-hidden="true" />
                  )}
                  <div className="ticket-actions no-print">
                    {canCheckIn(t, now) && (
                      <button
                        className="small checkin"
                        disabled={checkingInId === t.id}
                        onClick={() => handleCheckIn(t)}
                      >
                        {checkingInId === t.id ? 'İşleniyor...' : 'Check-in yap'}
                      </button>
                    )}
                    {t.status === 'CheckedIn' && (
                      <button className="small" onClick={() => handlePrint(t)}>
                        Yazdır
                      </button>
                    )}
                    {canCancel(t) && (
                      <button
                        className="small danger"
                        disabled={cancellingId === t.id}
                        onClick={() => handleCancel(t)}
                      >
                        {cancellingId === t.id ? 'İptal ediliyor...' : 'İptal Et'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

export default TicketsPage