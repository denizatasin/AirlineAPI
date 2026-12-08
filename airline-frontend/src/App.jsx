import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import BackButton from './components/BackButton'
import BalanceModal from './components/BalanceModal'
import Footer from './components/Footer'
import InfoPage from './components/InfoPage'
import Navbar from './components/Navbar'
import AdminAircraftsPage from './pages/admin/AdminAircraftsPage'
import AdminDestinationsPage from './pages/admin/AdminDestinationsPage'
import AdminFlightsPage from './pages/admin/AdminFlightsPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminHomePage from './pages/admin/AdminHomePage'
import AdminPassengersPage from './pages/admin/AdminPassengersPage'
import AdminSchedulesPage from './pages/admin/AdminSchedulesPage'
import AdminTicketsPage from './pages/admin/AdminTicketsPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import TicketsPage from './pages/common/TicketsPage'
import ProfilePage from './pages/passenger/ProfilePage'
import SearchFlightsPage from './pages/passenger/SearchFlightsPage'
import { authFetch } from './shared/api'
import { clearToken, getCurrentUser, saveToken } from './shared/auth'

// Yönetim Paneli'nin alt sayfaları (hepsinde "← Yönetim Paneli" butonu görünür)
const ADMIN_SUB_PAGES = ['dashboard', 'flights', 'tickets', 'schedules', 'aircrafts', 'destinations', 'passengers']

// Kullanıcının rolüne göre ilk açılacak sayfa
function homePageFor(user) {
  return user?.role === 'Admin' ? 'adminHome' : 'search'
}

// Yolcunun bakiyesini ve milini API'den okur. Okunamazsa null döner.
async function fetchWallet() {
  try {
    const response = await authFetch('/api/Passengers/me')
    if (!response.ok) return null
    const data = await response.json()
    return { balance: data.balance, miles: data.miles, tier: data.tier }
  } catch {
    return null
  }
}

function App() {
  const [user, setUser] = useState(getCurrentUser) // giriş yapmış kullanıcı (yoksa null)
  // açık sayfa: 'search' | 'tickets' | 'profile' | 'login' | 'register' | 'adminHome' | ADMIN_SUB_PAGES
  const [page, setPage] = useState(() => homePageFor(user))
  const [notice, setNotice] = useState('') // giriş sayfasında gösterilecek bilgi mesajı
  const [balance, setBalance] = useState(null) // yolcunun bakiyesi (yolcu değilse null)
  const [miles, setMiles] = useState(null) // yolcunun mil puanı (yolcu değilse null)
  const [tier, setTier] = useState('Classic') // üyelik seviyesi
  const [balanceOpen, setBalanceOpen] = useState(false) // "Bakiye yükle" penceresi açık mı
  const [infoKey, setInfoKey] = useState('') // açık bilgi sayfası (page === 'info' iken)
  const scrollTarget = useRef(null) // sayfa açılınca kaydırılacak bölümün id'si (footer bağlantıları için)

  const isPassenger = user?.role === 'Passenger'

  // Bakiyeyi sunucudan yeniden okur (satın alma, iptal, yükleme sonrası çağrılır)
  const refreshBalance = useCallback(async () => {
    const wallet = await fetchWallet()
    if (wallet !== null) {
      setBalance(wallet.balance)
      setMiles(wallet.miles)
      setTier(wallet.tier)
    }
  }, [])

  useEffect(() => {
    if (!isPassenger) return
    fetchWallet().then((wallet) => {
      if (wallet !== null) {
        setBalance(wallet.balance)
        setMiles(wallet.miles)
        setTier(wallet.tier)
      }
    })
  }, [isPassenger])

  function handleLoginSuccess(token) {
    saveToken(token)
    const loggedInUser = getCurrentUser()
    setUser(loggedInUser)
    setNotice('')
    setPage(homePageFor(loggedInUser)) // yolcu -> uçuş arama, admin -> yönetim paneli
  }

  function handleRegisterSuccess() {
    setNotice('Kayıt başarılı! Şimdi giriş yapabilirsin.')
    setPage('login')
  }

  function handleResetSuccess() {
    setNotice('Şifren değiştirildi! Yeni şifrenle giriş yapabilirsin.')
    setPage('login')
  }

  function handleLogout() {
    clearToken()
    setUser(null)
    setBalance(null)
    setMiles(null)
    setBalanceOpen(false)
    setPage('search')
  }

  const isAdmin = user?.role === 'Admin'

  // Sayfa değişince: istenen bölüme kaydır, yoksa en üste dön
  useEffect(() => {
    const id = scrollTarget.current
    scrollTarget.current = null
    if (!id) {
      window.scrollTo(0, 0)
      return
    }
    // Bölüm, veri yüklenince ekrana geldiği için birkaç kez dener
    let tries = 0
    const timer = setInterval(() => {
      const element = document.getElementById(id)
      tries += 1
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      if (element || tries >= 20) clearInterval(timer)
    }, 100)
    return () => clearInterval(timer)
  }, [page, infoKey])

  // Footer bağlantılarına basılınca
  function handleFooterLink(link) {
    if (link.info) {
      setInfoKey(link.info)
      setPage('info')
    } else if (link.scroll) {
      if (page === 'search') {
        document.getElementById(link.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        scrollTarget.current = link.scroll
        setPage('search')
      }
    } else if (link.action === 'balance') {
      if (isPassenger) setBalanceOpen(true)
      else setPage('login')
    } else if (link.action === 'password') {
      setPage(user ? 'profile' : 'forgot')
    } else if (link.go === 'tickets' || link.go === 'profile') {
      setPage(user ? link.go : 'login')
    } else {
      if (page === link.go) window.scrollTo({ top: 0, behavior: 'smooth' })
      setPage(link.go)
    }
  }

  return (
    <>
      <Navbar
        user={user}
        page={page}
        balance={balance}
        miles={miles}
        tier={tier}
        onBalanceClick={() => setBalanceOpen(true)}
        onNavigate={setPage}
        onLogout={handleLogout}
      />

      <main className="page">
        {isAdmin && ADMIN_SUB_PAGES.includes(page) && (
          <BackButton text="← Yönetim Paneli" onClick={() => setPage('adminHome')} />
        )}
        {!isAdmin && user && (page === 'tickets' || page === 'profile') && (
          <BackButton text="← Uçuş Ara" onClick={() => setPage('search')} />
        )}
        {page === 'info' && <BackButton text="← Uçuş Ara" onClick={() => setPage('search')} />}
        {!user && (page === 'login' || page === 'register' || page === 'forgot') && (
          <BackButton text="← Uçuş Ara" onClick={() => setPage('search')} />
        )}

        {page === 'info' && <InfoPage pageKey={infoKey} />}
        {page === 'search' && (
          <SearchFlightsPage
            user={user}
            balance={balance}
            miles={miles}
            tier={tier}
            onBalanceChange={refreshBalance}
            onTopUp={() => setBalanceOpen(true)}
            onViewTickets={() => setPage('tickets')}
          />
        )}
        {page === 'profile' && isPassenger && (
          <ProfilePage balance={balance} miles={miles} onTopUp={() => setBalanceOpen(true)} />
        )}
        {page === 'tickets' && user && (isAdmin ? <AdminTicketsPage /> : <TicketsPage user={user} onBalanceChange={refreshBalance} />)}
        {page === 'adminHome' && isAdmin && <AdminHomePage onNavigate={setPage} />}
        {page === 'dashboard' && isAdmin && <AdminDashboardPage />}
        {page === 'flights' && isAdmin && <AdminFlightsPage />}
        {page === 'schedules' && isAdmin && <AdminSchedulesPage />}
        {page === 'aircrafts' && isAdmin && <AdminAircraftsPage />}
        {page === 'destinations' && isAdmin && <AdminDestinationsPage />}
        {page === 'passengers' && isAdmin && <AdminPassengersPage />}
        {page === 'login' && (
          <LoginPage notice={notice} onLoginSuccess={handleLoginSuccess} onForgot={() => { setNotice(''); setPage('forgot') }} />
        )}
        {page === 'forgot' && !user && (
          <ForgotPasswordPage onSuccess={handleResetSuccess} onBack={() => setPage('login')} />
        )}
        {page === 'register' && (
          <RegisterPage onRegisterSuccess={handleRegisterSuccess} />
        )}
      </main>

      {!isAdmin && <Footer onLink={handleFooterLink} />}

      {balanceOpen && isPassenger && (
        <BalanceModal
          balance={balance}
          onClose={() => setBalanceOpen(false)}
          onDone={refreshBalance}
        />
      )}
    </>
  )
}

export default App