import { useState } from 'react'
import { readError } from '../../shared/api'

// notice: kayıttan sonra gösterilen "Kayıt başarılı" mesajı
// onForgot: "Şifremi unuttum" sayfasına geçer
// onLoginSuccess: giriş başarılı olunca App'in çalıştıracağı fonksiyon
function LoginPage({ notice, onLoginSuccess, onForgot }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault() // sayfanın yeniden yüklenmesini engelle
    setError('')
    setSubmitting(true)

    try {
      const response = await fetch('/api/Auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      if (!response.ok) {
        setError(await readError(response))
        return
      }

      const data = await response.json()
      onLoginSuccess(data.token)
    } catch {
      setError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card">
      <h1>Giriş Yap</h1>

      {notice && <div className="message success">{notice}</div>}
      {error && <div className="message error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <label>
          Kullanıcı adı
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>

        <label>
          Şifre
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
        </button>

        <button type="button" className="inline-link forgot-link" onClick={onForgot}>
          Şifremi unuttum
        </button>
      </form>
    </div>
  )
}

export default LoginPage