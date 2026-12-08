import { useState } from 'react'
import { readError } from '../../shared/api'

// Şifre sıfırlama: kullanıcı adı + email + TC/pasaport kayıttakiyle eşleşmeli
function ForgotPasswordPage({ onSuccess, onBack }) {
  const [form, setForm] = useState({
    username: '',
    email: '',
    identityNumber: '',
    newPassword: '',
    newPassword2: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (form.newPassword !== form.newPassword2) {
      setError('Yeni şifreler aynı değil.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/Auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          identityNumber: form.identityNumber,
          newPassword: form.newPassword,
        }),
      })

      if (!response.ok) {
        setError(await readError(response))
        return
      }
      onSuccess()
    } catch {
      setError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card">
      <h1>Şifremi Unuttum</h1>
      <p className="hint">
        Kayıt olurken girdiğin bilgileri doğrula, ardından yeni şifreni belirle.
        Admin hesapları bu yöntemi kullanamaz.
      </p>

      {error && <div className="message error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <label>
          Kullanıcı adı
          <input value={form.username} onChange={(e) => setField('username', e.target.value)} required />
        </label>

        <label>
          Kayıtlı e-posta
          <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
        </label>

        <label>
          TC kimlik / pasaport no
          <input
            value={form.identityNumber}
            onChange={(e) => setField('identityNumber', e.target.value)}
            required
          />
        </label>

        <label>
          Yeni şifre (en az 6 karakter)
          <input
            type="password"
            minLength={6}
            value={form.newPassword}
            onChange={(e) => setField('newPassword', e.target.value)}
            required
          />
        </label>

        <label>
          Yeni şifre (tekrar)
          <input
            type="password"
            minLength={6}
            value={form.newPassword2}
            onChange={(e) => setField('newPassword2', e.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Kaydediliyor...' : 'Şifreyi Sıfırla'}
        </button>
        <button type="button" className="inline-link forgot-link" onClick={onBack}>
          Girişe dön
        </button>
      </form>
    </div>
  )
}

export default ForgotPasswordPage
