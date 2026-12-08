import { useEffect, useState } from 'react'
import { FLEET } from '../shared/fleet'
import FleetImage from './FleetImage'
import FleetModal from './FleetModal'

const FEATURES = [
  { icon: '🎫', title: 'Online check-in', text: 'Uçuştan 24 saat önce check-in yap, QR kodlu biniş kartını hemen al.' },
  { icon: '💺', title: 'Kendi koltuğunu seç', text: 'Uçağın kabin planını görerek First, Business veya Economy’de istediğin koltuğu seç.' },
  { icon: '✈', title: 'Uçtukça mil kazan', text: 'Her uçuşta mil biriktir, sonraki biletlerinde indirim olarak kullan.' },
  { icon: '👑', title: 'Üyelik seviyeleri', text: 'Classic’ten Diamond’a yüksel; her seviyede ekstra bonus mil kazan.' },
]

// Ana sayfanın alt bölümleri: "Neden Deniz Airlines?" ve "Filomuz"
function HomeSections() {
  const [overview, setOverview] = useState(null)
  const [selected, setSelected] = useState(null) // detayı açılan uçak

  useEffect(() => {
    let cancelled = false
    fetch('/api/Public/overview')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled) setOverview(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const countOf = (model) => overview?.fleet?.find((f) => f.model === model)?.count ?? 0

  return (
    <>
      <section className="home-section">
        <h2>Neden Deniz Airlines?</h2>
        {overview && (
          <div className="why-stats">
            <div>
              <strong>{overview.cityCount}</strong>
              <span>şehre uçuş</span>
            </div>
            <div>
              <strong>{overview.routeCount}</strong>
              <span>uçuş hattı</span>
            </div>
            <div>
              <strong>{overview.aircraftCount}</strong>
              <span>uçaklık filo</span>
            </div>
          </div>
        )}
        <div className="why-features">
          {FEATURES.map((f) => (
            <div className="why-feature" key={f.title}>
              <span className="why-icon" aria-hidden="true">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section" id="fleet">
        <h2>Filomuz</h2>
        <div className="fleet-grid">
          {FLEET.map((plane) => (
            <button className="fleet-card" key={plane.model} onClick={() => setSelected(plane)}>
              <FleetImage src={plane.image} alt={plane.name} />
              <h3>{plane.name}</h3>
              <p>{plane.short}</p>
              <span className="fleet-more">Keşfet »</span>
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <FleetModal plane={selected} count={countOf(selected.model)} onClose={() => setSelected(null)} />
      )}
    </>
  )
}

export default HomeSections
