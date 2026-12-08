// Giriş bilgisini (JWT token) tarayıcıda saklayan ve okuyan yardımcı fonksiyonlar

const TOKEN_KEY = 'token'

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// Token'ın ortasındaki kısım (payload) base64 ile yazılmış bir JSON'dur. Onu açıp okuyoruz.
function decodePayload(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

// .NET claim adlarını bazen uzun adresle yazar
// (örn. "http://schemas.microsoft.com/.../role"), bazen kısa ("role"). İkisini de buluyoruz.
function findClaim(payload, shortName) {
  if (payload[shortName] !== undefined) return payload[shortName]
  const entry = Object.entries(payload).find(([key]) => key.endsWith('/' + shortName))
  return entry ? entry[1] : undefined
}

// Giriş yapmış kullanıcıyı döndürür. Giriş yoksa veya token'ın süresi dolduysa null.
export function getCurrentUser() {
  const token = getToken()
  if (!token) return null

  const payload = decodePayload(token)
  if (!payload || payload.exp * 1000 < Date.now()) {
    clearToken()
    return null
  }

  return {
    username: findClaim(payload, 'name') ?? payload.unique_name,
    role: findClaim(payload, 'role'),
    passengerId: payload.PassengerId ?? null,
  }
}