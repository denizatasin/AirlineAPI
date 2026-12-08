// Arama için metni sadeleştirir: büyük/küçük harf ve Türkçe karakter farkını yok sayar.
// "İzmir" -> "izmir", "Şanlıurfa" -> "sanliurfa"
export function normalizeText(text) {
  return String(text)
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

// "new yor" yazınca "TK1 · İstanbul → New York" eşleşir:
// yazılan her kelime, seçeneğin yazısında geçmeli (sırası önemli değil).
export function matchesQuery(optionText, query) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = normalizeText(optionText)
  return words.every((word) => text.includes(word))
}
