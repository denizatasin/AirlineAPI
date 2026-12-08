import { useState } from 'react'
import { matchesQuery } from '../shared/search'

// Yazarak aranabilen ÇOKLU seçim: arama kutusu + işaretlenebilir liste.
// "izmir" yazıp "Görünenlerin hepsini seç" dersen tüm İzmir hatları seçilir.
//  options  : [{ value, label, search? }]
//  values   : seçili değerler (string dizisi), onChange(yeniDizi)
function SearchMultiSelect({ values, onChange, options, placeholder = 'Hat ara: uçuş no veya şehir' }) {
  const [query, setQuery] = useState('')

  const matches = options.filter((o) => matchesQuery(`${o.label} ${o.search ?? ''}`, query))
  const selectedSet = new Set(values)

  function toggle(value) {
    onChange(selectedSet.has(value) ? values.filter((v) => v !== value) : [...values, value])
  }

  function selectAllShown() {
    onChange([...new Set([...values, ...matches.map((o) => o.value)])])
  }

  function unselectAllShown() {
    const shown = new Set(matches.map((o) => o.value))
    onChange(values.filter((v) => !shown.has(v)))
  }

  return (
    <div className="multi-select">
      <input
        type="text"
        autoComplete="off"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault()
        }}
      />
      <div className="multi-select-actions">
        <button type="button" className="small" onClick={selectAllShown} disabled={matches.length === 0}>
          Görünenlerin hepsini seç ({matches.length})
        </button>
        <button type="button" className="small danger" onClick={unselectAllShown} disabled={matches.length === 0}>
          Görünenleri kaldır
        </button>
        <span className="multi-select-count">{values.length} hat seçili</span>
      </div>
      <ul className="multi-select-list">
        {matches.length === 0 ? (
          <li className="search-select-empty">Eşleşen hat yok</li>
        ) : (
          matches.map((option) => (
            <li key={option.value}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={selectedSet.has(option.value)}
                  onChange={() => toggle(option.value)}
                />
                {option.label}
              </label>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

export default SearchMultiSelect
