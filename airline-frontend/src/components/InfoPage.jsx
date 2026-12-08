import { INFO_PAGES } from '../shared/info'
import { TIERS } from '../shared/tiers'
import { formatMiles } from '../shared/format'
import TierBadge from './TierBadge'

// Footer'daki bilgi sayfalarını gösterir. Metinler shared/info.js dosyasında.
function InfoPage({ pageKey }) {
  const info = INFO_PAGES[pageKey]
  if (!info) return null

  return (
    <article className="info-page">
      <h1>{info.title}</h1>
      <p className="info-intro">{info.intro}</p>

      {info.sections.map((section) => (
        <section key={section.h}>
          <h2>{section.h}</h2>
          {section.p?.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {section.list && (
            <ul>
              {section.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {info.extra === 'tiers' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seviye</th>
                <th>Gereken mil (son 12 ay)</th>
                <th>Uçuş başına bonus</th>
              </tr>
            </thead>
            <tbody>
              {TIERS.map((t) => (
                <tr key={t.name}>
                  <td>
                    <TierBadge tier={t.name} />
                  </td>
                  <td>{t.min === 0 ? 'Başlangıç seviyesi' : `${formatMiles(t.min)} mil`}</td>
                  <td>{t.bonus === 0 ? '-' : `%${t.bonus}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}

export default InfoPage
