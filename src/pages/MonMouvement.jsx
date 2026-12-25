import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { Card, PageHero, Section } from '../components/Layout.jsx'
import { api } from '../lib/api.js'
import { formatDate } from '../data/content.js'
import { t } from '../i18n/index.jsx'

// Réduit une photo de téléphone (souvent 4 à 8 Mo) à 1600 px de large : envoi rapide, même en 3G.
async function shrink(file) {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
  return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
}

const input = 'w-full border border-stone bg-white px-3 py-2'

export default function MonMouvement() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ title: '', date: new Date().toISOString().slice(0, 10), text: '' })
  const [files, setFiles] = useState([])
  const [state, setState] = useState({ sending: false, message: '', error: '' })

  const load = useCallback(() => {
    api('/activites/').then(setItems).catch(() => {})
  }, [])
  useEffect(() => {
    if (user?.association) load()
  }, [user, load])

  if (!user) return <Navigate to="/connexion" replace state={{ from: '/mon-mouvement' }} />

  const association = user.association

  async function submit(event) {
    event.preventDefault()
    setState({ sending: true, message: '', error: '' })
    try {
      const body = new FormData()
      Object.entries(form).forEach(([key, value]) => body.append(key, value))
      for (const file of files) body.append('images', await shrink(file))
      const created = await api('/activites/', { method: 'POST', body })
      setForm({ ...form, title: '', text: '' })
      setFiles([])
      event.target.reset()
      setState({
        sending: false,
        error: '',
        message:
          created.status === 'published'
            ? t('Activité publiée. Les photos sont dans la galerie.')
            : t('Activité envoyée. Elle sera publiée, avec ses photos dans la galerie, dès qu’un prêtre l’aura validée.'),
      })
      load()
    } catch (error) {
      setState({ sending: false, message: '', error: error.message || t('Envoi impossible. Réessayez.') })
    }
  }

  async function remove(item) {
    if (!window.confirm(t('Retirer cette activité ?'))) return
    await api(`/activites/${item.id}/`, { method: 'DELETE' })
    load()
  }

  return (
    <>
      <PageHero kicker={t('Mon mouvement')} title={association ? association.name : t('Publier une activité')}>
        {t('Racontez une activité de votre mouvement : quelques lignes et vos photos. Les photos rejoignent automatiquement la galerie du site.')}
      </PageHero>

      <Section>
        {!association ? (
          <Card className="mx-auto max-w-2xl">
            <p className="text-muted">
              {t('Votre compte n’est relié à aucun mouvement. Si vous êtes responsable d’un groupe, demandez à l’administrateur du site de relier votre compte à votre mouvement.')}
            </p>
          </Card>
        ) : (
          <div className="mx-auto grid max-w-2xl gap-10">
            <form onSubmit={submit} className="grid gap-4">
              <label className="grid gap-1 text-sm">
                {t('Titre de l’activité')}
                <input required maxLength={300} className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="grid gap-1 text-sm">
                {t('Date')}
                <input type="date" required className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="grid gap-1 text-sm">
                {t('Ce qui s’est passé')}
                <textarea required rows={5} maxLength={5000} className={input} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
              </label>
              <label className="grid gap-1 text-sm">
                {t('Photos (jusqu’à 12)')}
                <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, 12))} />
                <span className="text-xs text-muted">
                  {t('Évitez les visages d’enfants en gros plan sans l’accord de leurs parents.')}
                </span>
              </label>
              <button type="submit" disabled={state.sending} className="justify-self-start bg-wine px-5 py-2.5 text-sm text-cream uppercase disabled:opacity-60">
                {state.sending ? t('Envoi…') : t('Publier l’activité')}
              </button>
              {state.message ? <p className="text-sm text-wine">{state.message}</p> : null}
              {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            </form>

            <div>
              <h2 className="font-serif text-2xl">{t('Activités envoyées')}</h2>
              {items.length ? (
                <ul className="mt-4 grid gap-3">
                  {items.map((item) => (
                    <li key={item.id} className="border border-gold/30 bg-white p-4">
                      <p className="text-xs tracking-[0.15em] text-wine uppercase">
                        {formatDate(item.date)} · {t(item.status_label)}
                      </p>
                      <p className="font-serif mt-1 text-xl">{item.title}</p>
                      {item.photos.length ? (
                        <div className="mt-3 flex gap-2 overflow-x-auto">
                          {item.photos.map((src) => (
                            <img key={src} src={src} alt="" className="h-16 w-16 shrink-0 object-cover" />
                          ))}
                        </div>
                      ) : null}
                      {item.status !== 'published' ? (
                        <button type="button" onClick={() => remove(item)} className="mt-3 text-xs text-wine underline">
                          {t('Retirer')}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-muted">{t('Aucune activité pour le moment.')}</p>
              )}
              <p className="mt-6">
                <Link to={`/mouvements/${association.slug}`} className="text-sm text-wine underline">
                  {t('Voir la page du mouvement')}
                </Link>
              </p>
            </div>
          </div>
        )}
      </Section>
    </>
  )
}
