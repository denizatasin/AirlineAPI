import { useEffect } from 'react'
import { SPEC_FIELDS } from '../shared/fleet'
import FleetImage from './FleetImage'

// Seçilen uçak modelinin detayları: fotoğraf, "Bir bakışta" şeridi ve tanıtım yazısı
function FleetModal({ plane, count, onClose }) {
  // Esc tuşu ile kapat
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop top" onClick={onClose}>
      <div
        className="modal fleet-modal"
        role="dialog"
        aria-modal="true"
        aria-label={plane.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="fleet-close" onClick={onClose} aria-label="Kapat">
          ×
        </button>
        <div className="modal-body fleet-modal-body">
          <FleetImage src={plane.image} alt={plane.name} className="fleet-hero" />

          <h2 className="fleet-title">{plane.name}</h2>
          {count > 0 && (
            <span className="fleet-count">Filomuzda {count} adet</span>
          )}
          <p className="fleet-text">{plane.text}</p>

          <h3 className="fleet-glance-title">Bir bakışta {plane.name.replace(/^(Boeing|Airbus) /, '')}</h3>
          <div className="fleet-glance">
            {SPEC_FIELDS.map((f) => (
              <div className="fleet-spec" key={f.key}>
                <span className="fleet-spec-icon" aria-hidden="true">{f.icon}</span>
                <div>
                  <span className="fleet-spec-label">{f.label}</span>
                  <strong>{plane.specs[f.key]}</strong>
                </div>
              </div>
            ))}
          </div>
          <p className="fleet-note">
            Teknik değerler üreticinin yayımladığı yaklaşık değerlerdir. Görsel: {plane.maker}.
          </p>
        </div>
      </div>
    </div>
  )
}

export default FleetModal
