import { cityLabel } from './format'

// Backend mil geçmişi açıklamalarını İngilizce kaydediyor ("Flight TK2001 Istanbul - Ankara (Economy)").
// Bu fonksiyon onları ekranda Türkçe gösterir. Tanımadığı bir açıklamayı olduğu gibi bırakır.
const RULES = [
  {
    // Flight TK2001 Istanbul - Ankara (Economy)
    pattern: /^Flight (\S+) (.+) - (.+) \((.+)\)$/,
    text: (m) => `${m[1]} ${cityLabel(m[2])} → ${cityLabel(m[3])} uçuşu (${m[4]})`,
  },
  {
    // Gold membership bonus (+25%) for flight TK2001
    pattern: /^(\w+) membership bonus \(\+(\d+)%\) for flight (\S+)$/,
    text: (m) => `${m[1]} üyelik bonusu (+%${m[2]}) · ${m[3]} uçuşu`,
  },
  {
    // Ticket 235-123456 cancelled: miles returned
    pattern: /^Ticket (\S+) cancelled: miles returned$/,
    text: (m) => `Bilet ${m[1]} iptal edildi: miller iade edildi`,
  },
  {
    // Ticket 235-123456 reactivated: miles used again
    pattern: /^Ticket (\S+) reactivated: miles used again$/,
    text: (m) => `Bilet ${m[1]} yeniden etkinleştirildi: miller tekrar kullanıldı`,
  },
  {
    // Ticket 235-123456: 1000 miles used for a 100.00 TL discount
    pattern: /^Ticket (\S+): (\d+) miles used for a ([\d.,]+) TL discount$/,
    text: (m) => `Bilet ${m[1]}: ${Number(m[2]).toLocaleString('tr-TR')} mil kullanıldı (${m[3].replace('.', ',')} TL indirim)`,
  },
]

export function milesDescription(description) {
  for (const rule of RULES) {
    const match = description.match(rule.pattern)
    if (match) return rule.text(match)
  }
  return description
}
