import AdminCrudPage from '../../components/AdminCrudPage'
import { authFetch, readError } from '../../shared/api'

// Üretici -> modeller -> kapasite sınırları: sunucudaki liste (tek kaynak)
const catalogSource = { url: '/api/Aircrafts/catalog' }

const manufacturerSource = {
  ...catalogSource,
  toOptions: (catalog) => catalog.map((c) => ({ value: c.manufacturer, label: c.manufacturer })),
}

const modelSource = {
  ...catalogSource,
  toOptions: (catalog) =>
    catalog.flatMap((c) =>
      c.models.map((m) => ({
        value: m.name,
        label: `${m.name} · ${m.wideBody ? 'geniş gövde' : 'dar gövde'} · ${m.minCapacity}-${m.maxCapacity} koltuk`,
        search: c.manufacturer,
        manufacturer: c.manufacturer,
        min: m.minCapacity,
        max: m.maxCapacity,
      })),
    ),
}

// Seçilen modelin kapasite sınırları (modeller yüklenmeden önce genel sınır)
let catalogCache = null
async function loadCatalog() {
  if (!catalogCache) {
    const response = await authFetch('/api/Aircrafts/catalog')
    if (!response.ok) throw new Error(await readError(response))
    catalogCache = await response.json()
  }
  return catalogCache
}
async function findModel(modelName) {
  const catalog = await loadCatalog()
  for (const c of catalog) {
    const model = c.models.find((m) => m.name === modelName)
    if (model) return model
  }
  return null
}

// Formda seçili modelin (kapasite sınırlarıyla birlikte) seçenek kaydı
function modelOf(values, options) {
  return (options.model ?? []).find((o) => o.value === values.model)
}

const fields = [
  {
    name: 'tailNumber',
    label: 'Kuyruk No',
    type: 'text',
    attrs: { placeholder: 'TC-JDM', maxLength: 6, pattern: '[A-Za-z]{1,2}-[A-Za-z]{3}', title: 'Örn. TC-JDM (sadece A-Z harfleri)' },
    help: () => 'Sıradaki boş numara önerilir; istersen değiştirebilirsin. Sadece A-Z harfleri (Ö, Ç gibi harfler olmaz).',
  },
  { name: 'manufacturer', label: 'Üretici', type: 'select', source: manufacturerSource, searchable: true },
  {
    name: 'model',
    label: 'Model',
    type: 'select',
    source: modelSource,
    searchable: true,
    filterOptions: (all, values) => (values.manufacturer ? all.filter((o) => o.manufacturer === values.manufacturer) : []),
    help: (values) => (values.manufacturer ? '' : 'Önce üreticiyi seç.'),
  },
  {
    name: 'capacity',
    label: 'Kapasite',
    type: 'number',
    attrs: (values, options) => {
      const model = modelOf(values, options)
      return model ? { min: model.min, max: model.max } : { min: 50, max: 800 }
    },
    help: (values, options) => {
      const model = modelOf(values, options)
      return model
        ? `${model.value} için ${model.min} ile ${model.max} arasında olmalı.`
        : 'Önce modeli seç; modele göre izin verilen aralık burada görünür.'
    },
  },
]

const columns = [
  { label: 'Kuyruk No', render: (a) => a.tailNumber },
  { label: 'Üretici', render: (a) => a.manufacturer },
  { label: 'Model', render: (a) => a.model },
  { label: 'Kapasite', render: (a) => a.capacity },
]

// Üretici veya model değişince: model/kapasite uyumunu koru, sınırları göster
async function handleFieldChange(values, changed) {
  if (changed === 'manufacturer') {
    const catalog = await loadCatalog()
    const maker = catalog.find((c) => c.manufacturer === values.manufacturer)
    const stillValid = maker?.models.some((m) => m.name === values.model)
    return stillValid ? null : { model: '', capacity: '' }
  }
  if (changed === 'model') {
    const model = await findModel(values.model)
    if (!model) return null
    return {
      capacity: values.capacity === '' ? String(model.minCapacity) : values.capacity,
    }
  }
  return null
}

// Yeni uçak formu açılınca sıradaki kuyruk numarasını öner
async function suggestTailNumber() {
  const response = await authFetch('/api/Aircrafts/next-tail-number')
  if (!response.ok) return null
  const { tailNumber } = await response.json()
  return { tailNumber }
}

function AdminAircraftsPage() {
  return (
    <AdminCrudPage
      title="Uçaklar"
      hint="Filodaki uçaklar. Üretici ve model listeden seçilir; her modelin kapasitesi gerçekçi bir aralıkla sınırlıdır. Bir uçuş hattına atanmış uçak silinemez."
      endpoint="/api/Aircrafts"
      columns={columns}
      fields={fields}
      onFieldChange={handleFieldChange}
      onOpenNew={suggestTailNumber}
      fieldChangeOnEdit
      rowToValues={(a) => ({
        tailNumber: a.tailNumber,
        manufacturer: a.manufacturer,
        model: a.model,
        capacity: String(a.capacity),
      })}
      valuesToPayload={(v) => ({
        tailNumber: v.tailNumber.trim().toUpperCase(),
        manufacturer: v.manufacturer,
        model: v.model,
        capacity: Number(v.capacity),
      })}
      itemName={(a) => `${a.tailNumber} (${a.manufacturer} ${a.model})`}
    />
  )
}

export default AdminAircraftsPage
