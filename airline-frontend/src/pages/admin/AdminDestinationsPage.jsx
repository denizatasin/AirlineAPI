import AdminCrudPage from '../../components/AdminCrudPage'
import { authFetch } from '../../shared/api'
import { cityLabel } from '../../shared/format'

const fields = [
  { name: 'city', label: 'Şehir', type: 'text', attrs: { placeholder: 'Ankara' } },
  {
    name: 'rangeStart',
    label: 'Uçuş no aralığı (başlangıç)',
    type: 'number',
    attrs: { min: 1 },
    help: () => 'Yeni şehirde boş bir aralık önerilir; istersen değiştirebilirsin.',
  },
  { name: 'rangeEnd', label: 'Uçuş no aralığı (bitiş)', type: 'number', attrs: { min: 1 } },
  {
    name: 'distanceKm',
    label: "İstanbul'a mesafe (km)",
    type: 'number',
    attrs: { min: 1, max: 20000 },
  },
]

const columns = [
  { label: 'Şehir', render: (d) => cityLabel(d.city) },
  { label: 'Aralık başı', render: (d) => d.rangeStart },
  { label: 'Aralık sonu', render: (d) => d.rangeEnd },
  { label: 'Mesafe (km)', render: (d) => d.distanceKm.toLocaleString('tr-TR') },
]

// Yeni şehir formu açılınca başka şehirlerin aralığıyla çakışmayan boş bir aralık öner
async function suggestRange() {
  const response = await authFetch('/api/Destinations/next-range')
  if (!response.ok) return null
  const { rangeStart, rangeEnd } = await response.json()
  return { rangeStart: String(rangeStart), rangeEnd: String(rangeEnd) }
}

function AdminDestinationsPage() {
  return (
    <AdminCrudPage
      title="Şehirler"
      hint="Gidilen şehirler ve her şehre ayrılan uçuş numarası aralığı. Şehir adı büyük harfle başlamalı (örn. Ankara). Aralıklar birbiriyle çakışamaz ve çift sayıda numara içermelidir. Mesafe, yolcuların uçuşlardan kazanacağı mil puanını belirler. Uçuş hattı tanımlı bir şehir silinemez."
      endpoint="/api/Destinations"
      columns={columns}
      fields={fields}
      onOpenNew={suggestRange}
      rowToValues={(d) => ({
        city: d.city,
        rangeStart: String(d.rangeStart),
        rangeEnd: String(d.rangeEnd),
        distanceKm: String(d.distanceKm),
      })}
      valuesToPayload={(v) => ({
        city: v.city.trim(),
        rangeStart: Number(v.rangeStart),
        rangeEnd: Number(v.rangeEnd),
        distanceKm: Number(v.distanceKm),
      })}
      itemName={(d) => cityLabel(d.city)}
    />
  )
}

export default AdminDestinationsPage
