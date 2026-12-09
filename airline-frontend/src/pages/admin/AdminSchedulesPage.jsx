import { useRef } from 'react'
import AdminCrudPage from '../../components/AdminCrudPage'
import { authFetch, readError } from '../../shared/api'
import { cityLabel, formatPrice, formatTime } from '../../shared/format'

// Kalkış / varış kutusu: İstanbul + tanımlı şehirler
const citySource = {
  url: '/api/Destinations',
  toOptions: (destinations) =>
    [...new Set(['Istanbul', ...destinations.map((d) => d.city)])].map((city) => ({
      value: city,
      label: cityLabel(city),
      search: city,
    })),
}

// Uçak kutusu
const aircraftSource = {
  url: '/api/Aircrafts',
  toOptions: (aircrafts) =>
    aircrafts.map((a) => ({
      value: String(a.id),
      label: `${a.tailNumber} · ${a.manufacturer} ${a.model}`,
    })),
}

const fields = [
  { name: 'flightNumber', label: 'Uçuş No', type: 'text', attrs: { placeholder: 'TK50', maxLength: 7 } },
  { name: 'departure', label: 'Kalkış', type: 'select', source: citySource, searchable: true },
  { name: 'arrival', label: 'Varış', type: 'select', source: citySource, searchable: true },
  { name: 'departureTime', label: 'Kalkış saati', type: 'time' },
  { name: 'arrivalTime', label: 'Varış saati', type: 'time' },
  { name: 'price', label: 'Fiyat (₺)', type: 'number', attrs: { min: 0.01, max: 100000, step: '0.01' } },
  { name: 'aircraftId', label: 'Uçak', type: 'select', source: aircraftSource, searchable: true },
]

const columns = [
  { label: 'Uçuş No', render: (s) => s.flightNumber },
  { label: 'Kalkış', render: (s) => cityLabel(s.departure) },
  { label: 'Varış', render: (s) => cityLabel(s.arrival) },
  { label: 'Saat', render: (s) => `${formatTime(s.departureTime)} - ${formatTime(s.arrivalTime)}` },
  { label: 'Fiyat', render: (s) => formatPrice(s.price) },
  { label: 'Uçak', render: (s) => s.aircraft?.tailNumber ?? '-' },
]

// ---- Öneri yardımcıları (hepsi sadece öneri: admin değiştirebilir) ----
const pad = (n) => String(n).padStart(2, '0')
const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}
const fromMinutes = (total) => {
  const t = ((total % 1440) + 1440) % 1440
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`
}
// Uçuş süresi ≈ mesafe / 800 km/sa + 30 dk (kalkış-iniş), 5 dakikaya yuvarlanır
const estimateMinutes = (km) => Math.max(30, Math.round((km / 800) * 12 + 6) * 5)
// Fiyat ≈ 900 + 2,6 ₺/km, 50'ye yuvarlanır, 1000-50000 arasında
const estimatePrice = (km) => Math.min(50000, Math.max(1000, Math.round((900 + 2.6 * km) / 50) * 50))

async function loadDistances() {
  const response = await fetch('/api/Destinations')
  if (!response.ok) return {}
  const map = {}
  for (const d of await response.json()) map[d.city] = d.distanceKm
  return map
}

async function fetchNextNumber(departure, arrival) {
  const query = new URLSearchParams({ departure, arrival })
  const response = await authFetch(`/api/FlightSchedules/next-number?${query}`)
  if (!response.ok) throw new Error(await readError(response))
  const { flightNumber } = await response.json()
  return flightNumber
}

function AdminSchedulesPage() {
  // Son otomatik doldurulan değerler: admin elle değiştirdiyse üzerine yazma
  const auto = useRef({ price: '', arrivalTime: '' })

  // Kalkış/varış/kalkış saati değişince: uçuş no, fiyat ve varış saati önerilir
  async function handleFieldChange(values, changed) {
    const result = {}
    if ((changed === 'departure' || changed === 'arrival') && values.departure && values.arrival) {
      try {
        const flightNumber = await fetchNextNumber(values.departure, values.arrival)
        if (flightNumber) result.flightNumber = flightNumber
      } catch (err) {
        result.__error = err.message
      }
    }
    if (['departure', 'arrival', 'departureTime'].includes(changed) && values.departure && values.arrival) {
      const city = values.departure === 'Istanbul' ? values.arrival : values.departure
      const km = (await loadDistances())[city]
      if (km && (values.departure === 'Istanbul' || values.arrival === 'Istanbul')) {
        if (values.price === '' || values.price === auto.current.price) {
          result.price = String(estimatePrice(km))
          auto.current.price = result.price
        }
        if (values.departureTime && (values.arrivalTime === '' || values.arrivalTime === auto.current.arrivalTime)) {
          result.arrivalTime = fromMinutes(toMinutes(values.departureTime) + estimateMinutes(km))
          auto.current.arrivalTime = result.arrivalTime
        }
      }
    }
    return result
  }

  // Seçilen hattın dönüşünü hazır değerlerle yeni kayıt formunda aç
  async function startReturn(schedule, { openNew, notify }) {
    try {
      const flightNumber = await fetchNextNumber(schedule.arrival, schedule.departure)
      const dep = schedule.departureTime.slice(0, 5)
      const arr = schedule.arrivalTime.slice(0, 5)
      const duration = (toMinutes(arr) - toMinutes(dep) + 1440) % 1440
      const returnDeparture = fromMinutes(toMinutes(arr) + 60) // 1 saat yer hizmeti
      auto.current = { price: '', arrivalTime: '' }
      openNew({
        flightNumber: flightNumber ?? '',
        departure: schedule.arrival,
        arrival: schedule.departure,
        departureTime: returnDeparture,
        arrivalTime: fromMinutes(toMinutes(returnDeparture) + duration),
        price: String(schedule.price),
        aircraftId: String(schedule.aircraft?.id ?? ''),
      })
    } catch (err) {
      notify({ type: 'error', text: err.message })
    }
  }

  return (
    <AdminCrudPage
      title="Uçuş Hatları"
      hint="Kalkış ve varışı seçince uçuş numarası, fiyat ve (kalkış saatini girince) varış saati önerilir; hepsini değiştirebilirsin. ‘Dönüş hattı’ butonu, hattın ters yönünü hazır doldurulmuş formda açar. Sabit tarifeler: her gün tekrar eden uçuş şablonları. Tarihli uçuşlar bu hatlardan oluşturulur. Uçuşlar ve biletler hatlara bağlı olduğu için bir hattı silmek ona bağlı uçuşları ve biletleri de siler."
      endpoint="/api/FlightSchedules"
      columns={columns}
      fields={fields}
      onFieldChange={handleFieldChange}
      rowActions={(s, helpers) => (
        <button className="small" onClick={() => startReturn(s, helpers)}>
          Dönüş hattı
        </button>
      )}
      rowToValues={(s) => ({
        flightNumber: s.flightNumber,
        departure: s.departure,
        arrival: s.arrival,
        departureTime: s.departureTime.slice(0, 5),
        arrivalTime: s.arrivalTime.slice(0, 5),
        price: String(s.price),
        aircraftId: String(s.aircraft?.id ?? ''),
      })}
      valuesToPayload={(v) => ({
        flightNumber: v.flightNumber.trim().toUpperCase(),
        departure: v.departure,
        arrival: v.arrival,
        departureTime: `${v.departureTime}:00`,
        arrivalTime: `${v.arrivalTime}:00`,
        price: Number(v.price),
        aircraftId: Number(v.aircraftId),
      })}
      itemName={(s) => `${s.flightNumber} (${cityLabel(s.departure)} → ${cityLabel(s.arrival)})`}
      deleteWarning="DİKKAT: Bu hatta ait tüm uçuşlar ve satılmış biletler de silinebilir."
    />
  )
}

export default AdminSchedulesPage
