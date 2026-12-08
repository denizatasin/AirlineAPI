// Sayfanın altındaki bağlantı alanı.
// Her bağlantı: { text, go } ya da { text, info } ya da { text, scroll }
//   go: açılacak sayfa, info: bilgi sayfası anahtarı, scroll: ana sayfada kaydırılacak bölüm id'si
// onLink: bir bağlantıya basılınca App'e haber verir.
const COLUMNS = [
  {
    title: 'Bilet al ve yönet',
    links: [
      { text: 'Uçuş ara', go: 'search' },
      { text: 'Biletlerim', go: 'tickets' },
      { text: 'Check-in', go: 'tickets' },
      { text: 'Bakiye yükle', action: 'balance' },
      { text: 'Profilim', go: 'profile' },
    ],
  },
  {
    title: 'Keşfet',
    links: [
      { text: 'Filomuz', scroll: 'fleet' },
      { text: 'Popüler rotalar', scroll: 'routes' },
      { text: 'Kabinler', info: 'cabins' },
      { text: 'Üyelik seviyeleri', info: 'tiers' },
    ],
  },
  {
    title: 'Yardım',
    links: [
      { text: 'Check-in nasıl yapılır', info: 'checkin' },
      { text: 'İptal ve iade', info: 'cancel' },
      { text: 'Bakiye ve ödeme', info: 'payment' },
      { text: 'Mil kazanma ve harcama', info: 'miles' },
      { text: 'Şifre işlemleri', action: 'password' },
      { text: 'Bize ulaşın', info: 'contact' },
    ],
  },
  {
    title: 'Deniz Airlines',
    links: [
      { text: 'Hakkımızda', info: 'about' },
      { text: 'Gizlilik ve kullanım koşulları', info: 'privacy' },
    ],
  },
]

function Footer({ onLink }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-columns">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.text}>
                    <button type="button" onClick={() => onLink(link)}>
                      {link.text}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="footer-bottom">
          <span>© 2026 Deniz Airlines</span>
          <span>Bu site bir öğrenci projesidir, gerçek bir havayolu şirketi değildir.</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
