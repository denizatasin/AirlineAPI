import { useState } from 'react'
import { readError } from '../../shared/api'
import { GENDERS, identityLabel, NATIONALITIES, TURKEY } from '../../shared/profile'

function RegisterPage({ onRegisterSuccess }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    nationality: TURKEY,
    identityNumber: '',
    gender: '',
    birthDate: '',
    phone: '',
    username: '',
    password: '',
    password2: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (form.password !== form.password2) {
      setError('Şifreler aynı değil.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/Auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          password: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim().toLocaleUpperCase('tr-TR'), // soyad büyük harf olmalı
          email: form.email.trim(),
          nationality: form.nationality,
          identityNumber: form.identityNumber.trim(),
          gender: form.gender,
          phone: form.phone.trim() || null,
          birthDate: form.birthDate || null,
        }),
      })

      if (!response.ok) {
        setError(await readError(response))
        return
      }

      onRegisterSuccess()
    } catch {
      setError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card wide">
      <h1>Kayıt Ol</h1>

      {error && <div className="message error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <h2 className="form-section">Kişisel bilgiler</h2>
        <div className="form-grid">
          <label>
            Ad
            <input
              value={form.firstName}
              onChange={(e) => set('firstName', e.target.value)}
              placeholder="Örn: Deniz"
              required
            />
          </label>
          <label>
            Soyad
            <input
              value={form.lastName}
              onChange={(e) => set('lastName', e.target.value)}
              placeholder="Örn: KARA"
              required
            />
          </label>
          <label>
            Uyruk
            <select value={form.nationality} onChange={(e) => set('nationality', e.target.value)}>
              {NATIONALITIES.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {identityLabel(form.nationality)}
            <input
              value={form.identityNumber}
              onChange={(e) => set('identityNumber', e.target.value)}
              placeholder={form.nationality === TURKEY ? '11 haneli' : 'Pasaport numarası'}
              required
            />
          </label>
          <label>
            Cinsiyet
            <select value={form.gender} onChange={(e) => set('gender', e.target.value)} required>
              <option value="">Seçiniz</option>
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Doğum tarihi (isteğe bağlı)
            <input
              type="date"
              value={form.birthDate}
              onChange={(e) => set('birthDate', e.target.value)}
            />
          </label>
        </div>

        <h2 className="form-section">İletişim</h2>
        <div className="form-grid">
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder="ornek@mail.com"
              required
            />
          </label>
          <label>
            Telefon (isteğe bağlı)
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="05551234567"
            />
          </label>
        </div>

        <h2 className="form-section">Hesap</h2>
        <div className="form-grid">
          <label>
            Kullanıcı adı
            <input
              value={form.username}
              onChange={(e) => set('username', e.target.value)}
              required
            />
          </label>
          <span />
          <label>
            Şifre (en az 6 karakter)
            <input
              type="password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              minLength={6}
              required
            />
          </label>
          <label>
            Şifre tekrar
            <input
              type="password"
              value={form.password2}
              onChange={(e) => set('password2', e.target.value)}
              required
            />
          </label>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Kaydediliyor...' : 'Kayıt Ol'}
        </button>
      </form>
    </div>
  )
}

export default RegisterPage
