import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// Verilen metni QR koda çevirip resim olarak gösterir
function QrCode({ text, size = 96 }) {
  const [src, setSrc] = useState('')

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(text, { margin: 0, width: size * 3 })
      .then((url) => {
        if (!cancelled) setSrc(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [text, size])

  if (!src) return <div style={{ width: size, height: size }} />
  return <img className="qr-code" src={src} width={size} height={size} alt="Biniş kartı QR kodu" />
}

export default QrCode
