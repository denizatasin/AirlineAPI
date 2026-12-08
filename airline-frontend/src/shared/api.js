import { getToken } from './auth'

// Giriş gerektiren endpoint'ler için: token'ı isteğe "Authorization" başlığı olarak ekler.
export function authFetch(url, options = {}) {
  const token = getToken()
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
}

// API'nin döndürdüğü hata cevabından okunabilir bir mesaj çıkarır.
// API bazen düz yazı ("Invalid username or password."), bazen JSON döndürüyor.
export async function readError(response) {
  const text = await response.text()
  // 401: giriş sayfası kendi mesajını gönderir ("Kullanıcı adı veya şifre hatalı.").
  // Gövdesi boşsa token'ı eksik ya da süresi dolmuş demektir.
  if (response.status === 401 && !text) {
    return 'Bu işlem için giriş yapmalısın (oturum süresi dolmuş olabilir).'
  }
  try {
    const data = JSON.parse(text)
    if (data.detail) return data.detail
    if (data.errors) return Object.values(data.errors).flat().join(' ')
    if (data.title) return data.title
  } catch {
    // JSON değil, düz yazı
  }
  return text || `Hata: ${response.status}`
}