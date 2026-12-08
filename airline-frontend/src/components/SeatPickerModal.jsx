import { useEffect, useState } from 'react'
import { authFetch, readError } from '../shared/api'
import { cityLabel, formatDate, formatMiles, formatPrice, formatTime } from '../shared/format'
import { maxUsableMiles, milesOfSeat, priceOfSeat } from '../shared/seats'
import { bonusMiles, tierInfo } from '../shared/tiers'
import SeatMap from './SeatMap'

// Bilet almadan önce koltuk seçtiren pencere. Satın almayı da kendisi yapar.
//
// flight: bilet alınacak uçuş
// user: giriş yapmış yolcu
// onClose: Vazgeç / pencere dışına tıklama
// balance: yolcunun bakiyesi (null = bilinmiyor)
// miles: yolcunun mil puanı (null = bilinmiyor), tier: üyelik seviyesi
// onTopUp: "Bakiye yükle" butonuna basılınca çalışır
// onPurchased: bilet alınınca çalışır, API'nin döndürdüğü bileti verir
function SeatPickerModal({ flight, user, balance, miles, tier, onTopUp, onClose, onPurchased }) {
  const [seatMap, setSeatMap] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0) // değişince koltuk haritası yeniden yüklenir
  const [selectedSeat, setSelectedSeat] = useState('')
  const [buying, setBuying] = useState(false)
  const [buyError, setBuyError] = useState('')
  const [useMiles, setUseMiles] = useState(false) // "Milleri kullan" kutusu
  const [milesChoice, setMilesChoice] = useState(null) // kaydırıcı değeri (null = mümkün olan en çok)

  useEffect(() => {
    async function loadSeatMap() {
      try {
        const response = await fetch(`/api/Flights/${flight.id}/seats`)
        if (!response.ok) {
          setLoadError(`Koltuk haritası alınamadı (hata ${response.status}).`)
          return
        }
        setSeatMap(await response.json())
        setLoadError('')
      } catch {
        setLoadError('Sunucuya ulaşılamadı. API açık mı?')
      } finally {
        setLoading(false)
      }
    }

    loadSeatMap()
  }, [flight.id, reloadKey])

  // Escape tuşu pencereyi kapatır
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !buying) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [buying, onClose])

  // seat boşsa backend rastgele bir koltuk atar
  async function buy(seat, milesToUse) {
    setBuying(true)
    setBuyError('')
    try {
      const response = await authFetch('/api/Tickets', {
        method: 'POST',
        body: JSON.stringify({
          passengerId: Number(user.passengerId),
          flightId: flight.id,
          pricePaid: priceOfSeat(seatMap, seat),
          ...(seat ? { seatNumber: seat } : {}),
          ...(milesToUse > 0 ? { milesToUse } : {}),
        }),
      })
      if (!response.ok) {
        setBuyError(await readError(response))
        // Koltuk başkasına satılmış olabilir: haritayı yenile, seçimi sıfırla
        setSelectedSeat('')
        setReloadKey((key) => key + 1)
        return
      }
      onPurchased(await response.json())
    } catch {
      setBuyError('Sunucuya ulaşılamadı. API açık mı?')
    } finally {
      setBuying(false)
    }
  }

  const selectedPrice = priceOfSeat(seatMap, selectedSeat)
  // Mil kullanımı: fiyatın en fazla %50'si, 100 mil = 10 ₺
  const maxMiles = miles === null ? 0 : maxUsableMiles(selectedPrice, miles)
  const usedMiles = useMiles ? Math.min(milesChoice ?? maxMiles, maxMiles) : 0
  const discount = usedMiles * 0.1
  const toPay = selectedPrice - discount
  const earnedMiles = milesOfSeat(seatMap, selectedSeat)
  const tierBonus = bonusMiles(earnedMiles, tier)
  const insufficient = balance !== null && toPay > balance
  const soldOut = seatMap !== null && seatMap.availableSeats === 0

  return (
    <div className="modal-backdrop" onClick={() => !buying && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Koltuk seçimi"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Koltuk seç</h2>
          <p>
            {flight.flightNumber} · {cityLabel(flight.departure)} → {cityLabel(flight.arrival)}
            <br />
            {formatDate(flight.date)}, {formatTime(flight.departureTime)} ·{' '}
            Economy <strong>{formatPrice(flight.price)}</strong>
            {seatMap && ` · ${seatMap.availableSeats} boş koltuk`}
          </p>
        </div>

        <div className="modal-body">
          {buyError && <div className="message error">{buyError}</div>}
          {loading && <div className="message">Koltuk haritası yükleniyor...</div>}
          {loadError && <div className="message error">{loadError}</div>}
          {soldOut && <div className="message error">Bu uçuşta boş koltuk kalmadı.</div>}
          {seatMap && !soldOut && insufficient && (
            <div className="message error">
              Bakiyen yetersiz. Ödenecek tutar {formatPrice(toPay)}, bakiyen {formatPrice(balance)}.{' '}
              <button type="button" className="inline-link" onClick={onTopUp}>
                Bakiye yükle
              </button>
            </div>
          )}
          {seatMap && !soldOut && miles !== null && (
            <div className="miles-box">
              <div className="miles-line">
                <span>
                  ✈ Mil puanın: <strong>{formatMiles(miles)}</strong>
                </span>
                <span className="miles-earn">Bu uçuştan kazanacağın: +{formatMiles(earnedMiles)} mil
                  {tierBonus > 0 && ` (+${formatMiles(tierBonus)} ${tierInfo(tier).name} bonus)`}
                </span>
              </div>
              {maxMiles >= 100 ? (
                <>
                  <label className="miles-check">
                    <input
                      type="checkbox"
                      checked={useMiles}
                      onChange={(e) => setUseMiles(e.target.checked)}
                    />
                    Milleri kullanmak ister misin? (100 mil = 10 ₺, en fazla fiyatın %50'si)
                  </label>
                  {useMiles && (
                    <div className="miles-slider">
                      <input
                        type="range"
                        min="0"
                        max={maxMiles}
                        step="100"
                        value={usedMiles}
                        onChange={(e) => setMilesChoice(Number(e.target.value))}
                      />
                      <span>
                        {formatMiles(usedMiles)} mil → <strong>−{formatPrice(discount)}</strong> indirim
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <p className="hint">
                  Mil kullanabilmek için en az 100 milin olmalı. Uçuşları tamamladıkça mil kazanırsın.
                </p>
              )}
            </div>
          )}
          {seatMap && !soldOut && (
            <SeatMap seatMap={seatMap} selectedSeat={selectedSeat} onSelect={setSelectedSeat} />
          )}
        </div>

        <div className="modal-footer">
          <span className="modal-selection">
            {selectedSeat
              ? `Seçili koltuk: ${selectedSeat} · ${formatPrice(selectedPrice)}`
              : 'Koltuk seçmezsen Economy\'den rastgele atanır.'}
            {usedMiles > 0 && ` · Mil indirimiyle ödenecek: ${formatPrice(toPay)}`}
          </span>
          <div className="modal-buttons">
            <button type="button" className="small danger" disabled={buying} onClick={onClose}>
              Vazgeç
            </button>
            <button
              type="button"
              className="small"
              disabled={buying || soldOut || loading || Boolean(loadError) || insufficient}
              onClick={() => buy(selectedSeat, usedMiles)}
            >
              {buying
                ? 'Alınıyor...'
                : selectedSeat
                  ? `${selectedSeat} ile satın al · ${formatPrice(toPay)}`
                  : `Rastgele koltukla satın al · ${formatPrice(toPay)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SeatPickerModal
