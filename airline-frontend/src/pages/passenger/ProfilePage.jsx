import { useEffect, useState } from 'react'
import { authFetch, readError } from '../../shared/api'
import { formatMiles, formatPrice } from '../../shared/format'
import { milesDescription } from '../../shared/milesText'
import { GENDERS, identityLabel, NATIONALITIES } from '../../shared/profile'
import { TIERS, tierInfo } from '../../shared/tiers'
import TierBadge from '../../components/TierBadge'

// Üyelik kartı: seviye, son 12 ay mili, sonraki seviyeye ilerleme ve avantajlar
function TierCard({ profile }) {
  const info = tierInfo(profile.tier)
  const next = profile.nextTier ? tierInfo(profile.nextTier) : null
  const start = info.min
  const end = profile.nextTierMiles ?? start
  const progress = next ? Math.min(100, ((profile.statusMiles - start) / (end - start)) * 100) : 100

  return (
    <div className={`tier-card tier-${info.css}`}>
      <div className="tier-card-head">
        <div>
          <span className="tier-card-label">Üyelik seviyen</span>
          <strong className="tier-card-name">
            {info.icon} {info.name}
          </strong>
        </div>
        <div className="tier-card-miles">
          <span className="tier-card-label">Son 12 ayda uçuş mili</span>
          <strong>{formatMiles(profile.statusMiles)}</strong>
        </div>
      </div>

      <div className="tier-progress" aria-hidden="true">
        <div className="tier-progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <p className="tier-card-note">
        {next
          ? `${next.name} seviyesine ${formatMiles(end - profile.statusMiles)} mil kaldı.`
          : 'En üst seviyedesin, tebrikler!'}
        {info.bonus > 0
          ? ` Her uçuşta %${info.bonus} bonus mil kazanıyorsun.`
          : ' Silver seviyesinden itibaren her uçuşta bonus mil kazanırsın.'}
      </p>

      <div className="tier-ladder">
        {TIERS.map((t) => (
          <div key={t.name} className={`tier-step${t.name === profile.tier ? ' current' : ''}`}>
            <TierBadge tier={t.name} />
            <span>{t.min === 0 ? 'Başlangıç' : `${formatMiles(t.min)} mil`}</span>
            <span>{t.bonus > 0 ? `%${t.bonus} bonus` : 'Bonus yok'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Yolcunun kendi profili: istatistikler, bilgileri düzenleme ve şifre değiştirme.
//
// balance: güncel bakiye (App'ten gelir, bakiye yüklenince kendiliğinden güncellenir)
// miles: güncel mil puanı (App'ten gelir)
// onTopUp: "Bakiye yükle" penceresini açar
function ProfilePage({ balance, miles, onTopUp }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [history, setHistory] = useState([]) // mil geçmişi

  // Düzenlenebilir form değerleri
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { type, text }

  // Şifre formu
  const [pw, setPw] = useState({ current: '', next: '', next2: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMessage, setPwMessage] = useState(null)

  function applyProfile(data) {
    setProfile(data)
    setForm({
      email: data.email ?? '',
      phone: data.phone ?? '',
      gender: data.gender ?? '',
      nationality: data.nationality ?? '',
      identityNumber: '',
      birthDate: '',
    })
  }

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await authFetch('/api/Passengers/me')
        if (!response.ok) {
          setLoadError(await readError(response))
          return
        }
        applyProfile(await response.json())
      } catch {
        setLoadError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  // Mil geçmişi: mil değişince (satın alma, iptal...) yeniden okunur
  useEffect(() => {
    async function loadHistory() {
      try {
        const response = await authFetch('/api/Passengers/me/miles')
        if (response.ok) setHistory(await response.json())
      } catch {
        // geçmiş okunamazsa liste boş kalır
      }
    }

    loadHistory()
  }, [miles])

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const response = await authFetch('/api/Passengers/me', {
        method: 'PUT',
        body: JSON.stringify({
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          gender: form.gender || null,
          // Kilitli alanlar sadece boşken doldurulabilir; doluysa hiç göndermiyoruz
          nationality: profile.nationality ? null : form.nationality || null,
          identityNumber: profile.identityNumber ? null : form.identityNumber.trim() || null,
          birthDate: profile.birthDate ? null : form.birthDate || null,
        }),
      })
      if (!response.ok) {
        setMessage({ type: 'error', text: await readError(response) })
        return
      }
      applyProfile(await response.json())
      setMessage({ type: 'success', text: 'Profil güncellendi.' })
    } catch {
      setMessage({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    } finally {
      setSaving(false)
    }
  }

  async function handlePassword(event) {
    event.preventDefault()
    setPwMessage(null)
    if (pw.next !== pw.next2) {
      setPwMessage({ type: 'error', text: 'Yeni şifreler aynı değil.' })
      return
    }
    setPwSaving(true)
    try {
      const response = await authFetch('/api/Auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: pw.current, newPassword: pw.next }),
      })
      if (!response.ok) {
        setPwMessage({ type: 'error', text: await readError(response) })
        return
      }
      setPw({ current: '', next: '', next2: '' })
      setPwMessage({ type: 'success', text: 'Şifren değiştirildi.' })
    } catch {
      setPwMessage({ type: 'error', text: 'Sunucuya ulaşılamadı. API açık mı?' })
    } finally {
      setPwSaving(false)
    }
  }

  if (loading) return <div className="message">Yükleniyor...</div>
  if (loadError) return <div className="message error">{loadError}</div>
  if (!profile || !form) return null

  const missing = !profile.email || !profile.identityNumber || !profile.nationality || !profile.birthDate

  return (
    <>
      <h1>
        {profile.firstName} {profile.lastName}
      </h1>

      <TierCard profile={profile} />

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Bakiye</span>
          <strong>{formatPrice(balance ?? profile.balance)}</strong>
          <button type="button" className="small" onClick={onTopUp}>
            Bakiye yükle
          </button>
        </div>
        <div className="stat-card">
          <span className="stat-label">Mil puanı</span>
          <strong>✈ {formatMiles(miles ?? profile.miles)}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Tamamlanan uçuş</span>
          <strong>{profile.totalFlights}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Yaklaşan bilet</span>
          <strong>{profile.activeTickets}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Toplam harcama</span>
          <strong>{formatPrice(profile.totalSpent)}</strong>
        </div>
      </div>

      {missing && (
        <div className="message">
          Profilinde eksik bilgiler var. Aşağıdan tamamlayabilirsin. Kimlik, uyruk ve doğum tarihi bir kez
          girildikten sonra sadece yönetici değiştirebilir.
        </div>
      )}

      <div className="card wide profile-card">
        <h2>Kişisel bilgiler</h2>
        {message && <div className={`message ${message.type}`}>{message.text}</div>}
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <label>
              Ad
              <input value={profile.firstName} disabled />
            </label>
            <label>
              Soyad
              <input value={profile.lastName} disabled />
            </label>

            <label>
              Uyruk
              {profile.nationality ? (
                <input value={profile.nationality} disabled />
              ) : (
                <select
                  value={form.nationality}
                  onChange={(e) => setField('nationality', e.target.value)}
                  required
                >
                  <option value="">Seçiniz</option>
                  {NATIONALITIES.map((n) => (
                    <option key={n.value} value={n.value}>
                      {n.label}
                    </option>
                  ))}
                </select>
              )}
            </label>
            <label>
              {identityLabel(profile.nationality || form.nationality)}
              {profile.identityNumber ? (
                <input value={profile.identityNumber} disabled />
              ) : (
                <input
                  value={form.identityNumber}
                  onChange={(e) => setField('identityNumber', e.target.value)}
                  required
                />
              )}
            </label>

            <label>
              Doğum tarihi
              {profile.birthDate ? (
                <input type="date" value={profile.birthDate} disabled />
              ) : (
                <input
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => setField('birthDate', e.target.value)}
                  required
                />
              )}
            </label>
            <label>
              Cinsiyet
              <select value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                <option value="">Belirtilmedi</option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                required
              />
            </label>
            <label>
              Telefon
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="05551234567"
              />
            </label>
          </div>
          <button type="submit" disabled={saving}>
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </form>
      </div>

      <div className="card wide profile-card">
        <h2>Mil geçmişi</h2>
        <p className="hint">
          Her tamamlanan uçuş mesafe kadar mil kazandırır (en az 500 mil; Business ×1,5, First ×2). Üyelik
          seviyen bonus mil getirir. 100 mil = 10 ₺ indirimdir ve bir biletin en fazla %50'si mille ödenebilir.
          Mil harcamak seviyeni düşürmez, seviye sadece uçuşlardan kazanılan mile bağlıdır.
        </p>
        {history.length === 0 ? (
          <div className="message">Henüz mil hareketin yok. İlk uçuşunu tamamlayınca burada görünecek.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Açıklama</th>
                  <th>Mil</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.createdAt).toLocaleDateString('tr-TR')}</td>
                    <td>{milesDescription(h.description)}</td>
                    <td className={h.amount >= 0 ? 'miles-plus' : 'miles-minus'}>
                      {h.amount >= 0 ? '+' : '−'}
                      {formatMiles(Math.abs(h.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card wide profile-card">
        <h2>Şifre değiştir</h2>
        {pwMessage && <div className={`message ${pwMessage.type}`}>{pwMessage.text}</div>}
        <form onSubmit={handlePassword}>
          <div className="form-grid">
            <label>
              Mevcut şifre
              <input
                type="password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
                required
              />
            </label>
            <span />
            <label>
              Yeni şifre (en az 6 karakter)
              <input
                type="password"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                minLength={6}
                required
              />
            </label>
            <label>
              Yeni şifre tekrar
              <input
                type="password"
                value={pw.next2}
                onChange={(e) => setPw({ ...pw, next2: e.target.value })}
                required
              />
            </label>
          </div>
          <button type="submit" disabled={pwSaving}>
            {pwSaving ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
          </button>
        </form>
      </div>
    </>
  )
}

export default ProfilePage
