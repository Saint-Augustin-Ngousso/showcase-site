import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { Card, ComingSoon } from './Layout.jsx'
import { api } from '../lib/api.js'
import { locale, t } from '../i18n/index.jsx'

export function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return minutes <= 1 ? t('à l’instant') : t('il y a {n} min', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('il y a {n} h', { n: hours })
  return new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })
}

/** Mur de prière : intentions publiques et bouton « Je prie aussi ». `limit` : n'afficher que les plus récentes. */
export default function PrayerWall({ limit, reloadKey = 0 }) {
  const { hasRole } = useAuth()
  const [wall, setWall] = useState({ loading: true, items: [], error: false })
  const [prayed, setPrayed] = useState(() => new Set())

  const load = useCallback(() => {
    api('/intentions/', { auth: false })
      .then((items) => setWall({ loading: false, items, error: false }))
      .catch(() => setWall({ loading: false, items: [], error: true }))
  }, [])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  async function pray(id) {
    if (prayed.has(id)) return
    setPrayed((current) => new Set(current).add(id))
    try {
      const { prayed_count } = await api(`/intentions/${id}/pray/`, { method: 'POST', auth: false })
      setWall((current) => ({ ...current, items: current.items.map((i) => (i.id === id ? { ...i, prayed_count } : i)) }))
    } catch {
      /* compteur non mis à jour : sans gravité */
    }
  }

  async function remove(id) {
    if (!window.confirm(t('Supprimer définitivement cette intention ?'))) return
    await api(`/intentions/${id}/`, { method: 'DELETE' })
    setWall((current) => ({ ...current, items: current.items.filter((i) => i.id !== id) }))
  }

  const shown = limit ? wall.items.slice(0, limit) : wall.items
  const total = wall.items.reduce((sum, i) => sum + (i.prayed_count || 0), 0)

  return (
    <>
      {total ? (
        <p className="mb-4 text-sm text-wine">{t('{n} « Je prie aussi » sur le mur de prière', { n: total })}</p>
      ) : null}
      {wall.loading ? <p className="text-muted">{t("Chargement…")}</p> : null}
      {wall.error ? <ComingSoon>{t("Le mur de prière est momentanément indisponible.")}</ComingSoon> : null}
      {!wall.loading && !wall.error && !wall.items.length ? (
        <ComingSoon>{t("Aucune intention partagée pour le moment. Soyez le premier à confier la vôtre.")}</ComingSoon>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => (
          <Card key={item.id} className="flex flex-col">
            <p className="text-xs tracking-[0.2em] text-wine uppercase">
              {t(item.category_label)} · {timeAgo(item.created_at)}
            </p>
            <p className="mt-3 flex-1 whitespace-pre-line">{item.text}</p>
            <p className="mt-3 text-sm text-muted">{item.author_name || t('Un fidèle')}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => pray(item.id)}
                disabled={prayed.has(item.id)}
                className="border border-wine px-3 py-1.5 text-xs text-wine uppercase disabled:bg-wine disabled:text-cream"
              >
                {prayed.has(item.id) ? t('Je prie avec vous') : t('Je prie aussi')}
              </button>
              {item.prayed_count ? (
                <span className="text-xs text-muted">
                  {item.prayed_count} {item.prayed_count > 1 ? t('personnes prient') : t('personne prie')}
                </span>
              ) : null}
              {hasRole('pretre') ? (
                <button type="button" onClick={() => remove(item.id)} className="ml-auto text-xs text-wine underline">
                  {t("Supprimer")}
                </button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
