import AdminCrudPage from '../../components/AdminCrudPage'
import { authFetch, readError } from '../../shared/api'
import { formatPrice } from '../../shared/format'
import { GENDERS, genderLabel, NATIONALITIES } from '../../shared/profile'

const optional = { required: false }

const fields = [
  { name: 'firstName', label: 'Ad', type: 'text', attrs: { placeholder: 'Ahmet Can' } },
  { name: 'lastName', label: 'Soyad (büyük harf)', type: 'text', attrs: { placeholder: 'YILMAZ' } },
  { name: 'email', label: 'Email (isteğe bağlı)', type: 'email', attrs: optional },
  { name: 'nationality', label: 'Uyruk', type: 'select', required: false, options: NATIONALITIES },
  {
    name: 'identityNumber',
    label: 'TC / Pasaport No (uyruk gerekir)',
    type: 'text',
    attrs: optional,
  },
  { name: 'gender', label: 'Cinsiyet', type: 'select', required: false, options: GENDERS },
  { name: 'phone', label: 'Telefon', type: 'tel', attrs: optional },
  { name: 'birthDate', label: 'Doğum tarihi', type: 'date', attrs: optional },
]

const columns = [
  { label: 'No', render: (p) => p.id },
  { label: 'Kullanıcı adı', render: (p) => p.username ?? '— (hesap yok)' },
  { label: 'Ad', render: (p) => p.firstName },
  { label: 'Soyad', render: (p) => p.lastName },
  { label: 'Email', render: (p) => p.email ?? '-' },
  { label: 'TC / Pasaport', render: (p) => p.identityNumber ?? '-' },
  { label: 'Uyruk', render: (p) => p.nationality ?? '-' },
  { label: 'Cinsiyet', render: (p) => genderLabel(p.gender) },
  { label: 'Bakiye', render: (p) => formatPrice(p.balance) },
  { label: 'Mil', render: (p) => p.miles.toLocaleString('tr-TR') },
]

// Şifre görülemez (veritabanında sadece hash var). Admin bunun yerine şifreyi sıfırlar:
// rastgele bir geçici şifre üretilir ve SADECE BİR KEZ gösterilir.
async function resetPassword(passenger, { notify }) {
  if (!passenger.username) {
    notify({ type: 'error', text: 'Bu yolcunun giriş hesabı yok, şifresi sıfırlanamaz.' })
    return
  }
  const question =
    `${passenger.firstName} ${passenger.lastName} (${passenger.username}) için şifre sıfırlansın mı?\n\n` +
    'Eski şifre geçersiz olur ve yeni bir geçici şifre oluşturulur.'
  if (!window.confirm(question)) return
  try {
    const response = await authFetch(`/api/Auth/reset-password/${passenger.id}`, { method: 'POST' })
    if (!response.ok) {
      notify({ type: 'error', text: await readError(response) })
      return
    }
    const data = await response.json()
    notify({
      type: 'success',
      text:
        `Şifre sıfırlandı.\nKullanıcı adı: ${data.username}\nGeçici şifre: ${data.temporaryPassword}\n\n` +
        'Bu şifre bir daha gösterilmeyecek, yolcuya ilet. Yolcu girdikten sonra Profilim sayfasından değiştirmeli.',
    })
  } catch {
    notify({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
  }
}

// Yolcunun bakiyesini admin belirler (kutuya yazılan tutar yeni bakiye olur)
async function changeBalance(passenger, { reload, notify }) {
  const answer = window.prompt(
    `${passenger.firstName} ${passenger.lastName} için yeni bakiye (₺):`,
    String(passenger.balance),
  )
  if (answer === null) return
  const value = Number(answer.replace(',', '.'))
  if (answer.trim() === '' || Number.isNaN(value) || value < 0 || value > 1000000) {
    notify({ type: 'error', text: 'Bakiye 0 ile 1.000.000 ₺ arasında bir sayı olmalı.' })
    return
  }
  try {
    const response = await authFetch(`/api/Passengers/${passenger.id}/balance`, {
      method: 'PUT',
      body: JSON.stringify({ balance: value }),
    })
    if (!response.ok) {
      notify({ type: 'error', text: await readError(response) })
      return
    }
    notify({ type: 'success', text: 'Bakiye güncellendi.' })
    reload()
  } catch {
    notify({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
  }
}

function AdminPassengersPage() {
  return (
    <AdminCrudPage
      title="Yolcular"
      hint="Kayıtlı yolcu profilleri. Buradan eklenen yolcunun giriş hesabı olmaz; giriş hesabı Kayıt Ol sayfasından oluşur. Email ve TC/Pasaport no başka bir yolcuyla aynı olamaz."
      endpoint="/api/Passengers"
      columns={columns}
      fields={fields}
      rowToValues={(p) => ({
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email ?? '',
        nationality: p.nationality ?? '',
        identityNumber: p.identityNumber ?? '',
        gender: p.gender ?? '',
        phone: p.phone ?? '',
        birthDate: p.birthDate ?? '',
      })}
      valuesToPayload={(v) => ({
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim().toLocaleUpperCase('tr-TR'),
        email: v.email.trim() || null,
        nationality: v.nationality || null,
        identityNumber: v.identityNumber.trim() || null,
        gender: v.gender || null,
        phone: v.phone.trim() || null,
        birthDate: v.birthDate || null,
      })}
      rowActions={(p, helpers) => (
        <>
          <button className="small" onClick={() => changeBalance(p, helpers)}>
            Bakiye
          </button>
          <button className="small" onClick={() => resetPassword(p, helpers)}>
            Şifre sıfırla
          </button>
        </>
      )}
      itemName={(p) => `${p.firstName} ${p.lastName}`}
      deleteWarning="DİKKAT: Yolcunun biletleri de silinebilir."
    />
  )
}

export default AdminPassengersPage
