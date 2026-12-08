// Kuşbakışı koltuk haritası (burun yukarıda). Backend'in gönderdiği düzene göre çizilir.
//
// seatMap: GET /api/Flights/{id}/seats cevabı
// selectedSeat: seçili koltuk (örn. "12A") ya da ''
// onSelect: bir koltuğa tıklanınca çalışır (aynı koltuğa tekrar basınca '' gönderir)
import { formatPrice } from '../shared/format'

const CABIN_LABELS = {
  First: 'First Class',
  Business: 'Business Class',
  Economy: 'Economy',
}

function SeatMap({ seatMap, selectedSeat, onSelect }) {
  const taken = new Set(seatMap.takenSeats)
  // Ekonomi bölümünde 3 blok varsa geniş gövde (2 koridor), 2 blok ise dar gövde (1 koridor)
  const economy = seatMap.cabins.find((c) => c.name === 'Economy') ?? seatMap.cabins[0]
  const aisleCount = economy.layout.length - 1

  return (
    <div className="seat-map">
      <div className="seat-legend">
        <span>
          <i className="seat-sample free" /> Boş
        </span>
        <span>
          <i className="seat-sample taken" /> Dolu
        </span>
        <span>
          <i className="seat-sample selected" /> Seçili
        </span>
      </div>

      <div className="seat-wrap">
      <div className={`seat-plane ${aisleCount >= 2 ? 'wide' : 'narrow'}`}>
        <div className="seat-nose">
          <span>Ön</span>
        </div>

        {seatMap.cabins.map((cabin) => (
          <section key={cabin.name} className={`seat-cabin cabin-${cabin.name.toLowerCase()}`}>
            <h3 className="seat-cabin-title">
              {CABIN_LABELS[cabin.name] ?? cabin.name}
              <small> · {formatPrice(cabin.price)}</small>
            </h3>

            {cabin.rows.map((row) => {
              // Satırdaki koltukları koridorla ayrılmış bloklara böl (örn. 3-3-3)
              let offset = 0
              const blocks = cabin.layout.map((size) => {
                const seats = row.seats.slice(offset, offset + size)
                offset += size
                return { size, seats }
              })

              return (
                <div className="seat-row" key={row.number}>
                  <span className="seat-row-number">{row.number}</span>
                  <div className="seat-blocks">
                  {blocks.map((block, blockIndex) => (
                    <div className="seat-block" key={blockIndex}>
                      {Array.from({ length: block.size }, (_, i) => {
                        const seat = block.seats[i]
                        if (!seat) return <span key={i} className="seat-gap" />

                        const isTaken = taken.has(seat)
                        const isSelected = seat === selectedSeat
                        const letter = seat.slice(String(row.number).length)
                        return (
                          <button
                            key={seat}
                            type="button"
                            className={`seat${isTaken ? ' taken' : ''}${isSelected ? ' selected' : ''}`}
                            disabled={isTaken}
                            title={isTaken ? `${seat} (dolu)` : `${seat} · ${formatPrice(cabin.price)}`}
                            aria-label={isTaken ? `${seat} dolu` : `${seat} koltuğunu seç`}
                            onClick={() => onSelect(isSelected ? '' : seat)}
                          >
                            {letter}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                  </div>
                  <span className="seat-row-number" />
                </div>
              )
            })}
          </section>
        ))}

        <div className="seat-tail">Arka</div>
      </div>
      </div>
    </div>
  )
}

export default SeatMap
