import { useEffect, useState } from 'react'
import { authFetch, readError } from '../../shared/api'
import { formatDate, formatMiles, formatPrice } from '../../shared/format'

const CABIN_LABELS = { First: 'First', Business: 'Business', Economy: 'Economy' }

// "2026-11-05" -> "5.11"
function shortDay(date) {
  const [, month, day] = date.split('-')
  return `${Number(day)}.${Number(month)}`
}

function StatCard({ label, value, sub }) {
  return (
    <div className="dash-stat">
      <span className="dash-stat-label">{label}</span>
      <strong className="dash-stat-value">{value}</strong>
      {sub && <span className="dash-stat-sub">{sub}</span>}
    </div>
  )
}

// Yatay çubuk satırı: etiket + dolu çubuk + değer
function BarRow({ label, sub, percent, value }) {
  return (
    <div className="bar-row">
      <div className="bar-label">
        <span>{label}</span>
        {sub && <small>{sub}</small>}
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${Math.max(percent, 2)}%` }} />
      </div>
      <span className="bar-value">{value}</span>
    </div>
  )
}

// Admin istatistik paneli
function AdminDashboardPage() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    authFetch(`/api/Admin/dashboard?days=${days}`)
      .then(async (response) => {
        if (cancelled) return
        if (!response.ok) {
          setError(await readError(response))
          return
        }
        setError('')
        setData(await response.json())
      })
      .catch(() => {
        if (!cancelled) setError('Sunucuya ulaşılamadı. API açık mı?')
      })
    return () => {
      cancelled = true
    }
  }, [days])

  if (error) return <div className="message error">{error}</div>
  if (!data) return <p>Yükleniyor...</p>

  const maxDaily = Math.max(1, ...data.dailySales.map((d) => d.revenue))
  const maxRoute = Math.max(1, ...data.topRoutes.map((r) => r.tickets))
  const totalCabin = data.cabins.reduce((sum, c) => sum + c.tickets, 0)
  const labelEvery = Math.ceil(data.dailySales.length / 10)

  return (
    <>
      <h1>İstatistikler</h1>

      <div className="dash-stats">
        <StatCard label="Toplam gelir" value={formatPrice(data.totalRevenue)} sub="İptal edilenler hariç" />
        <StatCard
          label={`Son ${data.periodDays} gün geliri`}
          value={formatPrice(data.revenueInPeriod)}
          sub={`${data.ticketsInPeriod} bilet satıldı`}
        />
        <StatCard
          label="Yaklaşan uçuş doluluğu"
          value={`%${data.upcomingOccupancy.toLocaleString('tr-TR')}`}
          sub={`${data.upcomingFlights} uçuş`}
        />
        <StatCard
          label="Biletler"
          value={data.activeTickets}
          sub={`aktif · ${data.usedTickets} kullanıldı · ${data.cancelledTickets} iptal`}
        />
        <StatCard label="Yolcu sayısı" value={data.passengerCount} />
        <StatCard
          label="Yolcu bakiyeleri"
          value={formatPrice(data.totalPassengerBalance)}
          sub={`${formatMiles(data.totalMilesOutstanding)} mil dolaşımda`}
        />
      </div>

      <section className="dash-panel">
        <div className="dash-panel-head">
          <h2>Günlük satış geliri</h2>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={14}>Son 14 gün</option>
            <option value={30}>Son 30 gün</option>
            <option value={60}>Son 60 gün</option>
            <option value={90}>Son 90 gün</option>
          </select>
        </div>
        <div className="col-chart">
          {data.dailySales.map((d, i) => (
            <div
              className="col"
              key={d.date}
              title={`${formatDate(d.date)}: ${d.tickets} bilet, ${formatPrice(d.revenue)}`}
            >
              <div className="col-bar" style={{ height: `${(d.revenue / maxDaily) * 100}%` }} />
              <span className="col-label">{i % labelEvery === 0 ? shortDay(d.date) : ''}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="dash-two">
        <section className="dash-panel">
          <h2>En çok satan hatlar</h2>
          {data.topRoutes.length === 0 && <p className="hint">Henüz satış yok.</p>}
          {data.topRoutes.map((r) => (
            <BarRow
              key={r.flightNumber}
              label={r.flightNumber}
              sub={r.route}
              percent={(r.tickets / maxRoute) * 100}
              value={`${r.tickets} bilet`}
            />
          ))}
        </section>

        <section className="dash-panel">
          <h2>Kabin dağılımı</h2>
          {totalCabin === 0 && <p className="hint">Henüz satış yok.</p>}
          {data.cabins.map((c) => (
            <BarRow
              key={c.cabin}
              label={CABIN_LABELS[c.cabin] ?? c.cabin}
              percent={(c.tickets / totalCabin) * 100}
              value={`%${Math.round((c.tickets / totalCabin) * 100)}`}
            />
          ))}
        </section>
      </div>

      <section className="dash-panel">
        <h2>En dolu yaklaşan uçuşlar</h2>
        {data.fullestFlights.length === 0 && <p className="hint">Yaklaşan uçuşlarda henüz bilet yok.</p>}
        {data.fullestFlights.map((f) => (
          <BarRow
            key={f.flightId}
            label={f.flightNumber}
            sub={`${f.route} · ${formatDate(f.date)}`}
            percent={f.percent}
            value={`${f.sold}/${f.capacity} (%${f.percent.toLocaleString('tr-TR')})`}
          />
        ))}
      </section>
    </>
  )
}

export default AdminDashboardPage
