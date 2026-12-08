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

// Kalkış ve varış seçilince sıradaki boş uçuş numarasını sunucudan iste
async function suggestFlightNumber(values, changedName) {
  if (changedName !== 'departure' && changedName !== 'arrival') return null
  if (!values.departure || !values.arrival) return null
  const query = new URLSearchParams({ departure: values.departure, arrival: values.arrival })
  const response = await authFetch(`/api/FlightSchedules/next-number?${query}`)
  if (!response.ok) throw new Error(await readError(response))
  const { flightNumber } = await response.json()
  return flightNumber ? { flightNumber } : null
}

function AdminSchedulesPage() {
  return (
    <AdminCrudPage
      title="Uçuş Hatları"
      hint="Kalkış ve varışı seçince uçuş numarası otomatik gelir (değiştirebilirsin). Sabit tarifeler: her gün tekrar eden uçuş şablonları. Tarihli uçuşlar bu hatlardan oluşturulur. Uçuşlar ve biletler hatlara bağlı olduğu için bir hattı silmek ona bağlı uçuşları ve biletleri de siler."
      endpoint="/api/FlightSchedules"
      columns={columns}
      fields={fields}
      onFieldChange={suggestFlightNumber}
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
