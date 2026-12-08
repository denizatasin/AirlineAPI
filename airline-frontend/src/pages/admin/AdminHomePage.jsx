// Yönetim kartları: Admin'in erişebildiği tüm yönetim alanları
const MANAGEMENT_CARDS = [
  { page: 'dashboard', title: 'İstatistikler', text: 'Gelir, doluluk, en çok satan hatlar ve kabin dağılımı.' },
  { page: 'flights', title: 'Uçuşlar', text: 'Uçuşları listele, ara; tek tek veya tarih aralığı / birden fazla hatla toplu uçuş ekle, tarihini değiştir veya sil.' },
  { page: 'tickets', title: 'Tüm Biletler', text: 'Biletleri listele, durumunu değiştir, yeni bilet ekle veya sil.' },
  { page: 'schedules', title: 'Uçuş Hatları', text: 'Sabit uçuş tarifelerini ekle, düzenle ve sil.' },
  { page: 'aircrafts', title: 'Uçaklar', text: 'Filodaki uçakları ekle, düzenle ve sil.' },
  { page: 'destinations', title: 'Şehirler', text: 'Gidilen şehirleri ve uçuş numarası aralıklarını yönet.' },
  { page: 'passengers', title: 'Yolcular', text: 'Yolcu profillerini listele, düzenle ve sil.' },
]

// Yönetim paneli ana sayfası
function AdminHomePage({ onNavigate }) {
  return (
    <>
      <h1>Yönetim Paneli</h1>

      <div className="admin-cards">
        {MANAGEMENT_CARDS.map((card) => (
          <div className="admin-card" key={card.page}>
            <h2>{card.title}</h2>
            <p>{card.text}</p>
            <button className="small" onClick={() => onNavigate(card.page)}>
              Aç
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

export default AdminHomePage