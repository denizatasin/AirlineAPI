import { useEffect, useState } from 'react'
import { authFetch, readError } from '../../shared/api'
import { cityLabel, formatDate, formatPrice, formatTime } from '../../shared/format'
import SearchSelect from '../../components/SearchSelect'
import SearchMultiSelect from '../../components/SearchMultiSelect'

const PAGE_SIZE = 50 // tabloda bir seferde gösterilecek uçuş sayısı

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

const WEEKDAYS = [
  { value: 1, label: 'Pzt' },
  { value: 2, label: 'Sal' },
  { value: 3, label: 'Çar' },
  { value: 4, label: 'Per' },
  { value: 5, label: 'Cum' },
  { value: 6, label: 'Cmt' },
  { value: 0, label: 'Paz' },
]
const MAX_DAYS = 366 // sunucudaki üst sınırla aynı

// "2026-12-08" -> yerel saatte Date
function parseDateInput(value) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Başlangıçtan itibaren N ay sonrasının bir gün öncesi: 1 ay = "8 Ara - 7 Oca"
function endAfterMonths(startValue, months) {
  const start = parseDateInput(startValue)
  return toDateInputValue(new Date(start.getFullYear(), start.getMonth() + months, start.getDate() - 1))
}

// Seçilen aralıkta, seçilen günlere denk gelen gün sayısı
function countMatchingDays(startValue, endValue, weekdays) {
  if (!startValue || !endValue) return { days: 0, tooLong: false }
  const start = parseDateInput(startValue)
  const end = parseDateInput(endValue)
  const total = Math.round((end - start) / 86400000) + 1
  if (total < 1) return { days: 0, tooLong: false }
  if (total > MAX_DAYS) return { days: 0, tooLong: true }
  let days = 0
  for (let i = 0; i < total; i++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i).getDay()
    if (weekdays.length === 0 || weekdays.includes(day)) days++
  }
  return { days, tooLong: false }
}

// Admin için: oluşturulmuş uçuşları (Flight) listeler, filtreler ve siler
function AdminFlightsPage() {
  const [flights, setFlights] = useState([])
  const [ticketCounts, setTicketCounts] = useState({}) // { uçuşId: o uçuşa ait bilet sayısı }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null) // { type, text }
  const [reloadKey, setReloadKey] = useState(0) // değişince liste yeniden yüklenir

  const [search, setSearch] = useState('') // uçuş no veya şehir
  const [date, setDate] = useState('') // belirli bir gün
  const [showPast, setShowPast] = useState(false) // geçmiş uçuşlar da gösterilsin mi
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [now] = useState(() => new Date())

  // Yeni uçuş ekleme / uçuş tarihini değiştirme formu
  const [schedules, setSchedules] = useState([]) // seçilebilecek uçuş hatları
  const [formOpen, setFormOpen] = useState(false)
  const [editingFlight, setEditingFlight] = useState(null) // null = yeni uçuş
  const [formScheduleId, setFormScheduleId] = useState('')
  const [formDate, setFormDate] = useState('')
  const [repeatMode, setRepeatMode] = useState(false) // true = tekrarlı (toplu) ekleme
  const [repeatIds, setRepeatIds] = useState([]) // seçilen hatların id'leri (string)
  const [endDate, setEndDate] = useState('')
  const [weekdays, setWeekdays] = useState([]) // 0=Pazar ... 6=Cumartesi
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const [flightResponse, ticketResponse, scheduleResponse] = await Promise.all([
          fetch('/api/Flights'),
          authFetch('/api/Tickets'),
          fetch('/api/FlightSchedules'),
        ])
        if (!flightResponse.ok) {
          setError(`Uçuşlar alınamadı: sunucu hatası ${flightResponse.status}`)
          return
        }
        if (!ticketResponse.ok) {
          setError(await readError(ticketResponse))
          return
        }

        // Her uçuş için kaç bilet satıldığını say
        const counts = {}
        for (const ticket of await ticketResponse.json()) {
          counts[ticket.flight.id] = (counts[ticket.flight.id] ?? 0) + 1
        }

        setFlights(await flightResponse.json())
        if (scheduleResponse.ok) setSchedules(await scheduleResponse.json())
        setTicketCounts(counts)
        setError('')
      } catch {
        setError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [reloadKey])

  // Bir filtre değişince listeyi başa al
  function updateFilter(setter, value) {
    setter(value)
    setVisibleCount(PAGE_SIZE)
  }

  function openNewForm() {
    setEditingFlight(null)
    setFormScheduleId('')
    setFormDate('')
    setRepeatMode(false)
    setRepeatIds([])
    setEndDate('')
    setWeekdays([])
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(flight) {
    setEditingFlight(flight)
    setFormDate(flight.date)
    setFormError('')
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function closeForm() {
    setFormOpen(false)
    setEditingFlight(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setNotice(null)

    try {
      if (!editingFlight && repeatMode) {
        await submitRepeat()
        return
      }
      const response = editingFlight
        ? await authFetch(`/api/Flights/${editingFlight.id}`, {
            method: 'PUT',
            body: JSON.stringify({ date: formDate }),
          })
        : await authFetch('/api/Flights', {
            method: 'POST',
            body: JSON.stringify({ flightScheduleId: Number(formScheduleId), date: formDate }),
          })

      if (!response.ok) {
        setFormError(await readError(response))
        return
      }
      closeForm()
      setNotice({ type: 'success', text: editingFlight ? 'Uçuş tarihi güncellendi.' : 'Uçuş eklendi.' })
      setReloadKey((k) => k + 1)
    } catch {
      setFormError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSaving(false)
    }
  }

  async function submitRepeat() {
    if (repeatIds.length === 0) {
      setFormError('En az bir uçuş hattı seç.')
      return
    }
    if (endDate < formDate) {
      setFormError('Bitiş tarihi başlangıç tarihinden önce olamaz.')
      return
    }
    const response = await authFetch('/api/Flights/bulk', {
      method: 'POST',
      body: JSON.stringify({
        flightScheduleIds: repeatIds.map(Number),
        startDate: formDate,
        endDate,
        daysOfWeek: weekdays,
      }),
    })
    if (!response.ok) {
      setFormError(await readError(response))
      return
    }
    const result = await response.json()
    const extra = []
    if (result.skippedExisting > 0) extra.push(`${result.skippedExisting} tanesi zaten vardı`)
    if (result.skippedPast > 0) extra.push(`${result.skippedPast} tanesi geçmiş saat olduğu için atlandı`)
    closeForm()
    setNotice({
      type: 'success',
      text: `${result.created} uçuş eklendi${extra.length ? ` (${extra.join(', ')})` : ''}.`,
    })
    setReloadKey((k) => k + 1)
  }

  async function handleDelete(flight) {
    const question =
      `${flight.flightNumber} ${cityLabel(flight.departure)} → ${cityLabel(flight.arrival)}\n` +
      `${formatDate(flight.date)}\n\nBu uçuşu silmek istiyor musun?`
    if (!window.confirm(question)) return

    try {
      const response = await authFetch(`/api/Flights/${flight.id}`, { method: 'DELETE' })

      if (!response.ok) {
        setNotice({ type: 'error', text: await readError(response) })
        return
      }

      setNotice({ type: 'success', text: `${flight.flightNumber} (${formatDate(flight.date)}) silindi.` })
      setReloadKey((k) => k + 1) // listeyi yenile
    } catch {
      setNotice({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    }
  }

  const scheduleOptions = schedules.map((s) => ({
    value: String(s.id),
    label: `${s.flightNumber} · ${cityLabel(s.departure)} → ${cityLabel(s.arrival)} · ${formatTime(s.departureTime)}`,
  }))
  const repeatInfo = countMatchingDays(formDate, endDate, weekdays)
  const repeatTotal = repeatInfo.days * repeatIds.length

  const term = search.trim().toLowerCase()
  const filtered = flights
    .filter((f) => showPast || departureMoment(f) >= now)
    .filter((f) => !date || f.date === date)
    .filter((f) => `${f.flightNumber} ${f.departure} ${f.arrival}`.toLowerCase().includes(term))
    .sort((a, b) => departureMoment(a) - departureMoment(b))
  const shown = filtered.slice(0, visibleCount)

  return (
    <>
      <h1>Uçuşlar</h1>
      <p className="hint">
        Oluşturulmuş (tarihli) uçuşlar. Yeni uçuş ekleyebilir, tarihini değiştirebilirsin.
        Bileti satılmış bir uçuş silinemez.
      </p>

      {notice && <div className={`message ${notice.type}`}>{notice.text}</div>}
      {loading && <div className="message">Yükleniyor...</div>}
      {error && <div className="message error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="crud-toolbar">
            <button className="small" onClick={openNewForm}>
              + Yeni Uçuş
            </button>
          </div>

          {formOpen && (
            <div className="crud-form">
              <h2>
                {editingFlight
                  ? `${editingFlight.flightNumber} uçuşunun tarihini değiştir`
                  : 'Yeni uçuş'}
              </h2>
              {formError && <div className="message error">{formError}</div>}
              <form onSubmit={handleSubmit}>
                <div className="crud-fields">
                  {!editingFlight && (
                    <div className="mode-switch">
                      <label className="check">
                        <input type="radio" checked={!repeatMode} onChange={() => setRepeatMode(false)} />
                        Tek uçuş
                      </label>
                      <label className="check">
                        <input type="radio" checked={repeatMode} onChange={() => setRepeatMode(true)} />
                        Tekrarlı ekle (birden fazla gün / hat)
                      </label>
                    </div>
                  )}
                  {!editingFlight && !repeatMode && (
                    <label>
                      Uçuş hattı
                      <SearchSelect
                        value={formScheduleId}
                        onChange={setFormScheduleId}
                        options={scheduleOptions}
                        placeholder="Yaz: örn. new yor, TK1, izmir"
                        required
                      />
                    </label>
                  )}
                  {!editingFlight && repeatMode && (
                    <div className="repeat-lines">
                      <span className="field-title">Uçuş hatları (birden fazla seçebilirsin)</span>
                      <SearchMultiSelect values={repeatIds} onChange={setRepeatIds} options={scheduleOptions} />
                    </div>
                  )}
                  <label>
                    {repeatMode && !editingFlight ? 'Başlangıç tarihi' : 'Tarih'}
                    <input
                      type="date"
                      min={toDateInputValue(now)}
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </label>
                  {!editingFlight && repeatMode && (
                    <>
                      <label>
                        Bitiş tarihi
                        <input
                          type="date"
                          min={formDate || toDateInputValue(now)}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          required
                        />
                      </label>
                      <div className="range-shortcuts">
                        <span className="field-title">Hızlı süre:</span>
                        {[
                          ['1 ay', 1],
                          ['3 ay', 3],
                          ['6 ay', 6],
                          ['1 yıl', 12],
                        ].map(([label, months]) => (
                          <button
                            type="button"
                            key={label}
                            className="small"
                            disabled={!formDate}
                            title={formDate ? '' : 'Önce başlangıç tarihini seç'}
                            onClick={() => setEndDate(endAfterMonths(formDate, months))}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="weekday-picker">
                        <span className="field-title">Haftanın günleri (boş bırakırsan aralıktaki her gün):</span>
                        {WEEKDAYS.map((d) => (
                          <label className="check" key={d.value}>
                            <input
                              type="checkbox"
                              checked={weekdays.includes(d.value)}
                              onChange={() =>
                                setWeekdays((cur) =>
                                  cur.includes(d.value) ? cur.filter((x) => x !== d.value) : [...cur, d.value],
                                )
                              }
                            />
                            {d.label}
                          </label>
                        ))}
                        <button type="button" className="small" onClick={() => setWeekdays([0, 1, 2, 3, 4, 5, 6])}>
                          Hepsi
                        </button>
                        <button type="button" className="small danger" onClick={() => setWeekdays([])}>
                          Temizle
                        </button>
                      </div>
                      <div className="repeat-preview">
                        {repeatInfo.tooLong
                          ? `Tarih aralığı en fazla ${MAX_DAYS} gün olabilir.`
                          : repeatIds.length === 0 || repeatInfo.days === 0
                            ? 'Hat ve tarih aralığı seçince kaç uçuş oluşacağı burada görünür.'
                            : `${repeatIds.length} hat × ${repeatInfo.days} gün = en fazla ${repeatTotal} uçuş oluşturulacak${weekdays.length === 0 ? ' (her gün)' : ''} (zaten var olanlar ve geçmiş saatler atlanır).`}
                      </div>
                    </>
                  )}
                </div>
                <div className="crud-buttons">
                  <button type="submit" disabled={saving}>
                    {saving ? 'Kaydediliyor...' : repeatMode && !editingFlight ? 'Uçuşları oluştur' : 'Kaydet'}
                  </button>
                  <button type="button" className="small danger" onClick={closeForm}>
                    Vazgeç
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="filters">
            <input
              placeholder="Ara: uçuş no veya şehir"
              value={search}
              onChange={(e) => updateFilter(setSearch, e.target.value)}
            />
            <input
              type="date"
              value={date}
              onChange={(e) => updateFilter(setDate, e.target.value)}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={showPast}
                onChange={(e) => updateFilter(setShowPast, e.target.checked)}
              />
              Geçmiş uçuşları da göster
            </label>
          </div>

          <p className="count">
            {filtered.length} uçuş bulundu
            {filtered.length > shown.length && `, ilk ${shown.length} tanesi gösteriliyor`}
          </p>

          {filtered.length === 0 ? (
            <div className="message">
              Gösterilecek uçuş yok. “+ Yeni Uçuş” ile tekrarlı ekleme yaparak uçuş oluşturabilirsin.
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th>Uçuş No</th>
                    <th>Güzergâh</th>
                    <th>Saat</th>
                    <th>Fiyat</th>
                    <th>Bilet</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((f) => {
                    const tickets = ticketCounts[f.id] ?? 0
                    return (
                      <tr key={f.id}>
                        <td>{formatDate(f.date)}</td>
                        <td>{f.flightNumber}</td>
                        <td>
                          {cityLabel(f.departure)} → {cityLabel(f.arrival)}
                        </td>
                        <td>
                          {formatTime(f.departureTime)} - {formatTime(f.arrivalTime)}
                        </td>
                        <td className="price">{formatPrice(f.price)}</td>
                        <td>{tickets > 0 ? tickets : '-'}</td>
                        <td className="row-actions">
                          <button className="small" onClick={() => openEditForm(f)}>
                            Tarihi Değiştir
                          </button>
                          <button
                            className="small danger"
                            disabled={tickets > 0}
                            title={tickets > 0 ? 'Bileti olan uçuş silinemez' : ''}
                            onClick={() => handleDelete(f)}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    )
                  })}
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

export default AdminFlightsPage