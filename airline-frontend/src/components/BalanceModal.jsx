import { useEffect, useState } from 'react'
import { authFetch, readError } from '../shared/api'
import { formatPrice } from '../shared/format'

const QUICK_AMOUNTS = [500, 1000, 2500, 5000]

// Bakiye yükleme penceresi (gerçek ödeme yok, tutar direkt bakiyeye eklenir).
//
// balance: şu anki bakiye
// onClose: Vazgeç / pencere dışına tıklama / Escape
// onDone: yükleme başarılı olunca çalışır (App bakiyeyi yeniden okur)
function BalanceModal({ balance, onClose, onDone }) {
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [saving, onClose])

  async function handleSubmit(event) {
    event.preventDefault()
    const value = Number(amount)
    if (!value || value < 1 || value > 50000) {
      setError('Tutar 1 ile 50.000 ₺ arasında olmalı.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const response = await authFetch('/api/Passengers/me/balance', {
        method: 'POST',
        body: JSON.stringify({ amount: value }),
      })
      if (!response.ok) {
        setError(await readError(response))
        return
      }
      onDone()
      onClose()
    } catch {
      setError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop top" onClick={() => !saving && onClose()}>
      <div
        className="modal small-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Bakiye yükle"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-header">
            <h2>Bakiye yükle</h2>
            <p>
              Mevcut bakiyen: <strong>{formatPrice(balance ?? 0)}</strong>
            </p>
          </div>

          <div className="modal-body">
            {error && <div className="message error">{error}</div>}
            <div className="quick-amounts">
              {QUICK_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`small${Number(amount) === value ? ' active' : ''}`}
                  onClick={() => setAmount(String(value))}
                >
                  +{formatPrice(value)}
                </button>
              ))}
            </div>
            <label className="balance-input">
              Yüklenecek tutar (₺)
              <input
                type="number"
                min="1"
                max="50000"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </label>
            <p className="hint">Tek seferde en fazla 50.000 ₺ yüklenebilir.</p>
          </div>

          <div className="modal-footer">
            <span />
            <div className="modal-buttons">
              <button type="button" className="small danger" disabled={saving} onClick={onClose}>
                Vazgeç
              </button>
              <button type="submit" className="small" disabled={saving}>
                {saving ? 'Yükleniyor...' : 'Bakiye Yükle'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default BalanceModal
