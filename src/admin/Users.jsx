import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ROLE_LABELS, useAuth } from '../auth/AuthContext.jsx'
import { api } from '../lib/api.js'

export default function Users() {
  const { user: me, hasRole } = useAuth()
  const [users, setUsers] = useState([])
  const [priests, setPriests] = useState([])
  const [associations, setAssociations] = useState([])
  const [choosing, setChoosing] = useState(null) // { user, role } : rôle de prêtre en attente du choix du nom
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (role) params.set('role', role)
    api(`/users/?${params}`).then(setUsers).catch((err) => setError(err.message))
  }, [q, role])

  useEffect(() => {
    api('/priests/').then(setPriests).catch(() => {})
  }, [users])

  useEffect(() => {
    api('/associations/').then(setAssociations).catch(() => {})
  }, [])

  useEffect(() => {
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [load])

  if (!hasRole('admin')) return <Navigate to="/espace" replace />
  const currentCure = users.find((u) => u.role === 'cure')

  async function patch(user, body, label) {
    setError('')
    setMessage('')
    try {
      await api(`/users/${user.id}/`, { method: 'PATCH', body })
      setMessage(`${user.name} : ${label}.`)
      setChoosing(null)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <h1 className="font-serif text-3xl">Utilisateurs et rôles</h1>
      <div className="mt-2 max-w-3xl space-y-1 text-sm text-muted">
        <p>Toute personne qui se connecte avec Google devient « paroissien ». Attribuez ici les rôles de l’équipe :</p>
        <ul className="list-disc pl-5">
          <li><strong>Secrétariat</strong> : informations pratiques, demandes reçues, propose annonces et événements.</li>
          <li><strong>Prêtre</strong> : publie, valide, modifie et supprime tout le contenu ; modère les intentions.</li>
          <li><strong>Administrateur</strong> : tout, plus les rôles et les comptes pour les dons.</li>
          <li>
            <strong>Curé</strong> : les mêmes droits que l’administrateur. Une seule personne porte ce titre
            {currentCure ? <> — actuellement <strong>{currentCure.name}</strong></> : ' — personne pour le moment'}.
            Pour le transmettre, changez d’abord le rôle du curé actuel.
          </li>
        </ul>
        <p>La personne doit s’être connectée une première fois pour apparaître dans la liste.</p>
        <p>Pour le rôle <strong>Prêtre</strong>, choisissez son nom parmi les prêtres de la paroisse (rubrique « Prêtres »).</p>
      </div>
      {message ? <p className="mt-3 border border-gold bg-gold-light/40 px-3 py-2 text-sm">{message}</p> : null}
      {error ? <p className="mt-3 border border-wine/40 bg-wine/5 px-3 py-2 text-sm text-wine">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <input type="search" placeholder="Nom ou e-mail…" value={q} onChange={(e) => setQ(e.target.value)} className="border border-stone bg-white px-3 py-2 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="border border-stone bg-white px-3 py-2 text-sm">
          <option value="">Tous les rôles</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 overflow-x-auto border border-gold/30 bg-white">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-stone text-wine">
            <tr>
              <th className="px-3 py-2">Personne</th>
              <th className="px-3 py-2">Rôle</th>
              <th className="px-3 py-2">Responsable du mouvement</th>
              <th className="px-3 py-2">Dernière connexion</th>
              <th className="px-3 py-2">Compte</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone">
            {users.map((user) => {
              const self = user.id === me.id
              return (
                <tr key={user.id} className={user.is_active ? '' : 'opacity-50'}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" /> : null}
                      <div>
                        <p className="font-medium">{user.name}{self ? ' (vous)' : ''}</p>
                        <p className="text-xs text-muted">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={user.role}
                      disabled={self || user.is_superuser}
                      onChange={(e) => {
                        const next = e.target.value
                        if (next === 'pretre') return setChoosing({ user, role: next })
                        if (['cure', 'admin'].includes(next) && !window.confirm(`Donner le rôle « ${ROLE_LABELS[next]} » à ${user.name} ? Cette personne pourra gérer les rôles et les comptes de dons.`)) return
                        patch(user, { role: next }, `rôle « ${ROLE_LABELS[next]} »`)
                      }}
                      className="border border-stone px-2 py-1"
                    >
                      {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {choosing?.user.id === user.id ? (
                      <select
                        autoFocus
                        defaultValue=""
                        onChange={(e) => {
                          const priest = priests.find((p) => String(p.id) === e.target.value)
                          if (priest) patch(user, { role: 'pretre', priest: priest.id }, `prêtre : ${priest.title} ${priest.name}`)
                        }}
                        className="mt-1 block border border-gold px-2 py-1"
                      >
                        <option value="" disabled>Quel prêtre ?</option>
                        {priests.map((p) => (
                          <option key={p.id} value={p.id} disabled={Boolean(p.user && p.user !== user.id)}>
                            {p.title} {p.name}{p.user && p.user !== user.id ? ` (déjà relié : ${p.user_email})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    {choosing?.user.id === user.id ? (
                      <button type="button" onClick={() => setChoosing(null)} className="mt-1 text-xs text-wine underline">
                        Annuler
                      </button>
                    ) : user.priest_name ? (
                      <p className="mt-1 text-xs text-muted">{user.priest_name}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={user.association || ''}
                      onChange={(e) => {
                        const a = associations.find((x) => String(x.id) === e.target.value)
                        patch(user, { association: a ? a.id : null }, a ? `responsable de « ${a.name} »` : 'plus responsable de mouvement')
                      }}
                      className="max-w-[14rem] border border-stone px-2 py-1"
                    >
                      <option value="">—</option>
                      {associations.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2 text-muted">{user.last_login ? new Date(user.last_login).toLocaleString('fr-FR') : '—'}</td>
                  <td className="px-3 py-2">
                    {!self && !user.is_superuser ? (
                      <button
                        type="button"
                        onClick={() => patch(user, { is_active: !user.is_active }, user.is_active ? 'compte désactivé' : 'compte réactivé')}
                        className="text-xs text-wine underline"
                      >
                        {user.is_active ? 'Désactiver' : 'Réactiver'}
                      </button>
                    ) : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
