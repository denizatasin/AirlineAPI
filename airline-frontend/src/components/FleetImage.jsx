import { useState } from 'react'

// Uçak fotoğrafı. Dosya yoksa (henüz eklenmediyse) yerine uçak simgeli bir yer tutucu gösterir.
function FleetImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className={`fleet-img fleet-placeholder ${className}`} role="img" aria-label={alt}>
        <span>✈</span>
        <small>{alt}</small>
      </div>
    )
  }
  return <img className={`fleet-img ${className}`} src={src} alt={alt} onError={() => setFailed(true)} />
}

export default FleetImage
