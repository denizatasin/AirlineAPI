import { formatMiles, formatPrice } from '../shared/format'
import { tierInfo } from '../shared/tiers'

// Üst menü. Hangi bağlantıların görüneceği kullanıcının rolüne göre değişir.
//
// user: giriş yapmış kullanıcı (yoksa null)
// page: şu an açık olan sayfanın adı
// onNavigate: bir menüye tıklanınca çalışır, sayfa adını verir
// balance: yolcunun bakiyesi (yolcu değilse ya da henüz okunmadıysa null)
// miles: yolcunun mil puanı, tier: üyelik seviyesi
// onBalanceClick: bakiye kutusuna tıklanınca çalışır (bakiye yükleme penceresi)
// onLogout: Çıkış'a tıklanınca çalışır
function Navbar({ user, page, balance, miles, tier, onBalanceClick, onNavigate, onLogout }) {
  const isAdmin = user?.role === 'Admin'

  // Rolüne göre menü bağlantıları
  let links
  if (isAdmin) {
    links = [{ id: 'adminHome', text: 'Yönetim Paneli' }]
  } else if (user) {
    links = [
      { id: 'search', text: 'Uçuş Ara' },
      { id: 'tickets', text: 'Biletlerim' },
      { id: 'profile', text: 'Profilim' },
    ]
  } else {
    links = [{ id: 'search', text: 'Uçuş Ara' }]
  }

  const homePage = isAdmin ? 'adminHome' : 'search'

  return (
    <header className="navbar">
      <button className="brand" onClick={() => onNavigate(homePage)}>
        ✈ Deniz Airlines
      </button>
      {isAdmin && <span className="panel-tag">Yönetici Paneli</span>}

      <nav>
        {links.map((link) => (
          <button
            key={link.id}
            className={page === link.id ? 'link active' : 'link'}
            onClick={() => onNavigate(link.id)}
          >
            {link.text}
          </button>
        ))}
      </nav>

      <div className="nav-right">
        {user ? (
          <>
            {user.role === 'Passenger' && balance !== null && (
              <button className="balance-chip" title="Bakiye yükle" onClick={onBalanceClick}>
                Bakiye: {formatPrice(balance)} <b>+</b>
              </button>
            )}
            {user.role === 'Passenger' && miles !== null && (
              <button
                className={`balance-chip miles-chip tier-${tierInfo(tier).css}`}
                title={`${tierInfo(tier).name} üye · Profilini gör`}
                onClick={() => onNavigate('profile')}
              >
                {tierInfo(tier).icon} {formatMiles(miles)} mil
              </button>
            )}
            <span className="user-info">
              Merhaba, {user.username} ({user.role})
            </span>
            <button className="link" onClick={onLogout}>
              Çıkış
            </button>
          </>
        ) : (
          <>
            <button className="link" onClick={() => onNavigate('login')}>
              Giriş Yap
            </button>
            <button className="link" onClick={() => onNavigate('register')}>
              Kayıt Ol
            </button>
          </>
        )}
      </div>
    </header>
  )
}

export default Navbar