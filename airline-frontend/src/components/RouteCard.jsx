import { useEffect, useState } from 'react'
import { cityLabel, formatPrice } from '../shared/format'

// Aynı şehir için tekrar tekrar istek atmamak için hafıza (sayfa yenilenene kadar durur)
const photoCache = new Map()

// Wikipedia'dan şehrin fotoğrafını getirir. Bulamazsa null döner.
async function fetchCityPhoto(city) {
  if (photoCache.has(city)) return photoCache.get(city)

  let photo = null
  try {
    const title = encodeURIComponent(cityLabel(city))
    const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`)
    if (response.ok) {
      const data = await response.json()
      photo = data.thumbnail?.source ?? null
    }
  } catch {
    // internet yok / engellendi: fotoğrafsız devam
  }

  photoCache.set(city, photo)
  return photo
}

// route: { city, count, minPrice }, tone: renk numarası (0-5), onClick: karta basılınca
function RouteCard({ route, tone, onClick }) {
  const [photo, setPhoto] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetchCityPhoto(route.city).then((url) => {
      if (!cancelled) setPhoto(url)
    })
    return () => {
      cancelled = true
    }
  }, [route.city])

  return (
    <button className={`route-card tone-${tone}`} onClick={onClick}>
      {photo && (
        <img
          className="route-photo"
          src={photo}
          alt={cityLabel(route.city)}
          onError={() => setPhoto(null)}
        />
      )}
      <span className="route-body">
        <span className="route-from">İstanbul →</span>
        <span className="route-city">{cityLabel(route.city)}</span>
        <span className="route-meta">{route.count} uçuş</span>
        <span className="route-price">En düşük {formatPrice(route.minPrice)}</span>
      </span>
    </button>
  )
}

export default RouteCard