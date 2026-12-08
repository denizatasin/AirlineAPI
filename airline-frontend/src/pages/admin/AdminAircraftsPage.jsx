import AdminCrudPage from '../../components/AdminCrudPage'

// Formdaki alanlar (name = API'deki alan adı)
const fields = [
  { name: 'tailNumber', label: 'Kuyruk No', type: 'text', attrs: { placeholder: 'TC-JDM', maxLength: 6 } },
  { name: 'manufacturer', label: 'Üretici', type: 'text', attrs: { placeholder: 'Boeing' } },
  { name: 'model', label: 'Model', type: 'text', attrs: { placeholder: '737-800' } },
  { name: 'capacity', label: 'Kapasite (50-800)', type: 'number', attrs: { min: 50, max: 800 } },
]

const columns = [
  { label: 'Kuyruk No', render: (a) => a.tailNumber },
  { label: 'Üretici', render: (a) => a.manufacturer },
  { label: 'Model', render: (a) => a.model },
  { label: 'Kapasite', render: (a) => a.capacity },
]

function AdminAircraftsPage() {
  return (
    <AdminCrudPage
      title="Uçaklar"
      hint="Filodaki uçaklar. Bir uçuş hattına atanmış uçak silinemez."
      endpoint="/api/Aircrafts"
      columns={columns}
      fields={fields}
      rowToValues={(a) => ({
        tailNumber: a.tailNumber,
        manufacturer: a.manufacturer,
        model: a.model,
        capacity: String(a.capacity),
      })}
      valuesToPayload={(v) => ({
        tailNumber: v.tailNumber.trim().toUpperCase(),
        manufacturer: v.manufacturer.trim(),
        model: v.model.trim(),
        capacity: Number(v.capacity),
      })}
      itemName={(a) => `${a.tailNumber} (${a.manufacturer} ${a.model})`}
    />
  )
}

export default AdminAircraftsPage