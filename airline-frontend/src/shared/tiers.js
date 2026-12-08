// Üyelik seviyeleri (backend'deki MembershipTiers ile aynı değerler olmalı).
// Seviye, son 12 ayda uçuşlardan kazanılan mile göre belirlenir.
export const TIERS = [
  { name: 'Classic', css: 'classic', min: 0, bonus: 0, icon: '◇' },
  { name: 'Silver', css: 'silver', min: 10000, bonus: 10, icon: '◆' },
  { name: 'Gold', css: 'gold', min: 30000, bonus: 25, icon: '★' },
  { name: 'Diamond', css: 'diamond', min: 60000, bonus: 50, icon: '✦' },
]

export function tierInfo(name) {
  return TIERS.find((t) => t.name === name) ?? TIERS[0]
}

// Seviyenin her uçuşta verdiği bonus mil (örn. 8060 mil, Gold -> 2015)
export function bonusMiles(miles, tierName) {
  return Math.round((miles * tierInfo(tierName).bonus) / 100)
}
