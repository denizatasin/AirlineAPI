import { useState } from 'react'
import { matchesQuery } from '../shared/search'

// Yazarak aranabilen seçim kutusu (combobox).
//  options : [{ value, label, search? }]  (search: aramada ek olarak kullanılacak yazı)
//  value   : seçili değer (string), onChange(yeniDeğer)
function SearchSelect({ value, onChange, options, placeholder = 'Yazarak ara veya seç', required = false }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const selected = options.find((o) => o.value === value)
  const matches = options.filter((o) => matchesQuery(`${o.label} ${o.search ?? ''}`, query))

  function choose(option) {
    onChange(option.value)
    setOpen(false)
    setQuery('')
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, matches.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter' && open) {
      event.preventDefault() // formu göndermesin
      if (matches[active]) choose(matches[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div className="search-select">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        autoComplete="off"
        placeholder={placeholder}
        required={required}
        value={open ? query : (selected?.label ?? '')}
        onFocus={() => {
          setOpen(true)
          setQuery('')
          setActive(0)
        }}
        onClick={() => {
          if (!open) {
            setOpen(true)
            setQuery('')
            setActive(0)
          }
        }}
        onBlur={() => {
          setOpen(false)
          setQuery('')
        }}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <ul className="search-select-list" role="listbox">
          {matches.length === 0 ? (
            <li className="search-select-empty">Eşleşen sonuç yok</li>
          ) : (
            matches.map((option, index) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                className={`${index === active ? 'active' : ''} ${option.value === value ? 'chosen' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault() // kutu odağını kaybetmesin
                  choose(option)
                }}
                onMouseEnter={() => setActive(index)}
              >
                {option.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

export default SearchSelect
