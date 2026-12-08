import { tierInfo } from '../shared/tiers'

// Üyelik seviyesi rozeti. Her seviyenin kendi rengi var (CSS: .tier-classic, .tier-silver, ...)
function TierBadge({ tier, large = false }) {
  const info = tierInfo(tier)
  return (
    <span className={`tier-badge tier-${info.css}${large ? ' large' : ''}`}>
      {info.icon} {info.name}
    </span>
  )
}

export default TierBadge
