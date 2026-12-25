import { useState } from 'react'
import { API_URL } from '../lib/api.js'
import { t } from '../i18n/index.jsx'

// Partage d'un enseignement : le lien passe par l'API, qui donne à WhatsApp et Facebook
// le titre, le résumé et l'image, puis renvoie le visiteur vers la page.
export default function ShareButtons({ id, title }) {
  const [copied, setCopied] = useState(false)
  const url = new URL(`${API_URL}/partage/enseignements/${id}/`, window.location.origin).href
  const text = `${title} — ${url}`
  const button = 'inline-flex border border-wine px-4 py-2 text-sm text-wine uppercase hover:bg-wine hover:text-cream'

  async function copy() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // partage annulé : on copie le lien à la place
      }
    }
    await navigator.clipboard?.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs tracking-[0.15em] text-muted uppercase">{t('Partager')}</span>
      <a className={button} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
      <a className={button} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
        Facebook
      </a>
      <button type="button" className={button} onClick={copy}>
        {copied ? t('Lien copié') : t('Copier le lien')}
      </button>
    </div>
  )
}
