import { useEffect, useRef, useState } from 'react'
import { authFetch, readError } from '../shared/api'
import SearchSelect from './SearchSelect'

// Boş form değerleri: her alan için ''
function emptyValues(fields) {
  const values = {}
  for (const field of fields) values[field.name] = ''
  return values
}

// Admin yönetim sayfaları için ortak bileşen: liste + ekle + düzenle + sil.
// Her sayfa sadece "hangi alanlar var" bilgisini verir (bkz. AdminAircraftsPage.jsx).
//
//  title, hint     : sayfa başlığı ve açıklama yazısı
//  endpoint        : örn. '/api/Aircrafts'
//  columns         : tablo sütunları [{ label, render(satır) }]
//  fields          : form alanları [{ name, label, type, required, attrs, source, options }]
//                    (required: false = boş bırakılabilir, options = sabit seçenek listesi)
//  rowToValues     : tablodaki satırı -> form değerlerine çevirir (düzenleme için)
//                    (searchable: true = seçim kutusu yazarak aranabilir)
//  onFieldChange   : yeni kayıt formunda bir alan değişince çağrılır (isteğe bağlı):
//                    async (yeniDeğerler, değişenAlan) => ({ alan: değer }) | null
//                    Dönen değerler forma yazılır; hata fırlatırsa mesaj forma gösterilir.
//                    (filterOptions: (seçenekler, formDeğerleri, tablodakiSatırlar) => seçenekler — listeyi başka alana göre süzer;
//                     help: (formDeğerleri, tümSeçenekler) => yazı — kutunun altında küçük açıklama;
//                     attrs fonksiyon da olabilir: (formDeğerleri, tümSeçenekler) => ({ min, max }))
//                    (dönen nesnede __error: 'mesaj' varsa değerler yine doldurulur, mesaj forma yazılır)
//  fieldChangeOnEdit: true ise onFieldChange düzenleme formunda da çalışır
//  onOpenNew       : yeni kayıt formu açılınca çağrılır, async () => ({ alan: değer }) | null (örn. önerilen kuyruk no)
//  valuesToPayload : form değerlerini -> API'ye gidecek JSON'a çevirir
//  itemName        : silme sorusunda görünecek ad
//  deleteWarning   : silme sorusuna eklenecek uyarı (isteğe bağlı)
//  rowActions      : satıra ekstra buton eklemek için (isteğe bağlı):
//                    (satır, { reload, notify, openNew }) => JSX
//                    openNew(değerler): yeni kayıt formunu hazır değerlerle açar
function AdminCrudPage({
  title,
  hint,
  endpoint,
  columns,
  fields,
  rowToValues,
  valuesToPayload,
  itemName,
  deleteWarning,
  rowActions,
  onFieldChange,
  onOpenNew,
  fieldChangeOnEdit = false,
}) {
  const [rows, setRows] = useState([])
  const [options, setOptions] = useState({}) // seçim kutuları için: { alanAdı: [{ value, label }] }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null) // { type, text }
  const [reloadKey, setReloadKey] = useState(0) // değişince liste yeniden yüklenir
  const [search, setSearch] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null) // null = yeni kayıt
  const [values, setValues] = useState(() => emptyValues(fields))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const changeToken = useRef(0) // eski (geç gelen) otomatik doldurma sonuçlarını yok saymak için

  useEffect(() => {
    async function loadData() {
      try {
        const selectFields = fields.filter((f) => f.type === 'select' && f.source)
        const [listResponse, ...optionResponses] = await Promise.all([
          authFetch(endpoint),
          ...selectFields.map((f) => authFetch(f.source.url)),
        ])
        if (!listResponse.ok) {
          setError(await readError(listResponse))
          return
        }
        setRows(await listResponse.json())

        const loadedOptions = {}
        for (let i = 0; i < selectFields.length; i++) {
          if (optionResponses[i].ok) {
            loadedOptions[selectFields[i].name] = selectFields[i].source.toOptions(
              await optionResponses[i].json(),
            )
          }
        }
        setOptions(loadedOptions)
        setError('')
      } catch {
        setError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [endpoint, fields, reloadKey])

  function openNewForm() {
    setEditingId(null)
    setValues(emptyValues(fields))
    setFormError('')
    setFormOpen(true)
    if (onOpenNew) {
      const token = ++changeToken.current
      onOpenNew()
        .then((extra) => {
          if (token === changeToken.current && extra) setValues((current) => ({ ...current, ...extra }))
        })
        .catch(() => {}) // öneri gelmezse form boş kalır, sorun değil
    }
  }

  // Yeni kayıt formunu hazır değerlerle aç (örn. "dönüş hattı oluştur" butonu)
  function openNewWith(initial) {
    setEditingId(null)
    setValues({ ...emptyValues(fields), ...initial })
    setFormError('')
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openEditForm(row) {
    setEditingId(row.id)
    setValues(rowToValues(row))
    setFormError('')
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setFormError('')
  }

  // Bir alanın seçenekleri: sabit liste ya da sunucudan gelen, istenirse başka alana göre süzülmüş
  function optionsFor(field) {
    const all = field.options ?? options[field.name] ?? []
    return field.filterOptions ? field.filterOptions(all, values, rows) : all
  }

  async function handleChange(name, value) {
    const next = { ...values, [name]: value }
    setValues(next)
    if (!onFieldChange || (editingId !== null && !fieldChangeOnEdit)) return

    const token = ++changeToken.current
    try {
      const extra = await onFieldChange(next, name)
      if (token !== changeToken.current) return
      const { __error: softError, ...fieldValues } = extra ?? {}
      if (extra) setValues((current) => ({ ...current, ...fieldValues }))
      setFormError(softError ?? '') // __error: değerler yine doldurulur ama uyarı gösterilir
    } catch (err) {
      if (token === changeToken.current) setFormError(err.message)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setNotice(null)

    try {
      const isEdit = editingId !== null
      const response = await authFetch(isEdit ? `${endpoint}/${editingId}` : endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(valuesToPayload(values)),
      })
      if (!response.ok) {
        setFormError(await readError(response))
        return
      }
      closeForm()
      setNotice({ type: 'success', text: isEdit ? 'Kayıt güncellendi.' : 'Kayıt eklendi.' })
      setReloadKey((key) => key + 1)
    } catch {
      setFormError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(row) {
    const question = `${itemName(row)} silinsin mi?` + (deleteWarning ? `\n\n${deleteWarning}` : '')
    if (!window.confirm(question)) return

    setNotice(null)
    try {
      const response = await authFetch(`${endpoint}/${row.id}`, { method: 'DELETE' })
      if (!response.ok) {
        setNotice({ type: 'error', text: await readError(response) })
        return
      }
      setNotice({ type: 'success', text: 'Kayıt silindi.' })
      setReloadKey((key) => key + 1)
    } catch {
      setNotice({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    }
  }

  const query = search.trim().toLowerCase()
  const visibleRows = query
    ? rows.filter((row) => JSON.stringify(row).toLowerCase().includes(query))
    : rows

  return (
    <>
      <h1>{title}</h1>
      {hint && <p className="hint">{hint}</p>}

      {notice && <div className={`message ${notice.type}`}>{notice.text}</div>}
      {loading && <div className="message">Yükleniyor...</div>}
      {error && <div className="message error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="crud-toolbar">
            <input
              className="crud-search"
              type="search"
              placeholder="Ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="small" onClick={openNewForm}>
              + Yeni Ekle
            </button>
          </div>

          {formOpen && (
            <div className="crud-form">
              <h2>{editingId === null ? 'Yeni kayıt' : 'Kaydı düzenle'}</h2>
              {formError && <div className="message error">{formError}</div>}
              <form onSubmit={handleSubmit}>
                <div className="crud-fields">
                  {fields.map((field) => (
                    <label key={field.name}>
                      {field.label}
                      {field.type === 'select' && field.searchable ? (
                        <SearchSelect
                          value={values[field.name]}
                          onChange={(v) => handleChange(field.name, v)}
                          options={optionsFor(field)}
                          required={field.required !== false}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={values[field.name]}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          required={field.required !== false}
                        >
                          <option value="">{field.required === false ? 'Belirtilmedi' : 'Seçiniz'}</option>
                          {optionsFor(field).map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          value={values[field.name]}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          required
                          {...(typeof field.attrs === 'function' ? field.attrs(values, options) : field.attrs)}
                        />
                      )}
                      {field.help && <small className="field-help">{field.help(values, options)}</small>}
                    </label>
                  ))}
                </div>
                <div className="crud-buttons">
                  <button type="submit" disabled={saving}>
                    {saving ? 'Kaydediliyor...' : 'Kaydet'}
                  </button>
                  <button type="button" className="small danger" onClick={closeForm}>
                    Vazgeç
                  </button>
                </div>
              </form>
            </div>
          )}

          {visibleRows.length === 0 ? (
            <div className="message">
              {rows.length === 0 ? 'Henüz kayıt yok.' : 'Aramaya uyan kayıt bulunamadı.'}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column.label}>{column.label}</th>
                    ))}
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr key={row.id}>
                      {columns.map((column) => (
                        <td key={column.label}>{column.render(row)}</td>
                      ))}
                      <td className="row-actions">
                        {rowActions?.(row, {
                          reload: () => setReloadKey((key) => key + 1),
                          notify: setNotice,
                          openNew: openNewWith,
                        })}
                        <button className="small" onClick={() => openEditForm(row)}>
                          Düzenle
                        </button>
                        <button className="small danger" onClick={() => handleDelete(row)}>
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  )
}

export default AdminCrudPage
