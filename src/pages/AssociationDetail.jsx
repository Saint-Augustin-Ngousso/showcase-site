import { formatDate } from '../data/content.js'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useSite } from '../data/SiteContext.jsx'
import { PhotoGallery, Placeholder } from '../components/Media.jsx'
import { Card, ComingSoon, CtaLink, PageHero, Section } from '../components/Layout.jsx'
import { t } from '../i18n/index.jsx'

export function findAssociation(site, slug) {
  for (const platform of site.associationPlatforms) {
    const found = (platform.associations || []).find((a) => a.slug === slug)
    if (found) return { association: found, platform }
  }
  return {}
}

function Block({ title, children }) {
  if (!children) return null
  return (
    <div>
      <h2 className="font-serif text-2xl text-wine">{title}</h2>
      <p className="mt-3 whitespace-pre-line text-muted">{children}</p>
    </div>
  )
}

export default function AssociationDetail() {
  const { slug } = useParams()
  const site = useSite()
  const { association: a, platform } = findAssociation(site, slug)
  if (!a) return <Navigate to="/mouvements" replace />

  const photos = (a.media || []).filter((m) => m.kind === 'image')
  const activities = (site.news || []).filter((n) => n.association === a.slug)
  const facts = [
    [t('Saint patron'), a.patronSaint],
    [t('Réunion'), a.meeting],
    [t('Responsable'), a.leader],
    [t('Aumônier'), a.chaplain],
  ].filter(([, v]) => v)
  const hasText = a.description || a.charism || a.mission || a.history
  const siblings = (platform.associations || []).filter((x) => x.slug !== a.slug)

  return (
    <>
      <PageHero kicker={platform.name} title={a.name}>
        {a.summary || (a.patronSaint ? t('Sous le patronage de {saint}.', { saint: a.patronSaint }) : '')}
      </PageHero>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="grid gap-8">
            {a.photo ? <img src={a.photo} alt={a.name} className="max-h-[28rem] w-full object-cover" /> : null}
            {hasText ? (
              <>
                <Block title={t("Présentation")}>{a.description}</Block>
                <Block title={t("Charisme")}>{a.charism}</Block>
                <Block title={t("Missions")}>{a.mission}</Block>
                <Block title={t("Histoire du groupe")}>{a.history}</Block>
              </>
            ) : (
              <ComingSoon>{t("La fiche complète de ce groupe — histoire, missions, saint patron — sera publiée ici.")}</ComingSoon>
            )}
          </div>
          <aside className="grid content-start gap-4">
            {!a.photo ? <Placeholder label={a.name} className="h-48 w-full" /> : null}
            <Card>
              <p className="text-xs tracking-[0.2em] text-wine uppercase">{t("En bref")}</p>
              {facts.length ? (
                <dl className="mt-3 space-y-2 text-sm">
                  {facts.map(([label, value]) => (
                    <div key={label}>
                      <dt className="font-medium">{label}</dt>
                      <dd className="text-muted">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-muted">{t("Renseignez-vous au secrétariat paroissial.")}</p>
              )}
              {a.isYouth ? <p className="mt-3 text-xs tracking-wide text-wine uppercase">{t("Groupe de jeunes")}</p> : null}
              <div className="mt-5">
                <CtaLink to="/mouvements#servir">{t("Rejoindre ce groupe")}</CtaLink>
              </div>
            </Card>
          </aside>
        </div>
      </Section>

      {activities.length ? (
        <Section title={t('Nos activités')}>
          <div className="grid gap-8">
            {activities.map((n) => (
              <article key={n.slug} className="grid gap-3">
                <p className="text-xs tracking-[0.15em] text-wine uppercase">{formatDate(n.date)}</p>
                <h3 className="font-serif text-2xl">{n.title}</h3>
                <p className="whitespace-pre-line text-muted">{n.text}</p>
                {n.photos?.length ? (
                  <PhotoGallery items={n.photos.map((src, i) => ({ id: `${n.slug}-${i}`, src, caption: n.title }))} />
                ) : null}
              </article>
            ))}
          </div>
        </Section>
      ) : null}

      {photos.length ? (
        <Section tone="stone" title={t("En images")}>
          <PhotoGallery items={photos} />
        </Section>
      ) : null}

      {siblings.length ? (
        <Section title={t('Aussi dans : {name}', { name: platform.name })}>
          <div className="flex flex-wrap gap-2">
            {siblings.map((x) => (
              <Link key={x.slug} to={`/mouvements/${x.slug}`} className="border border-wine/30 px-3 py-1.5 text-sm text-wine hover:bg-wine hover:text-cream">
                {x.name}
              </Link>
            ))}
          </div>
          <p className="mt-8">
            <CtaLink to="/mouvements">{t("Tous les mouvements")}</CtaLink>
          </p>
        </Section>
      ) : null}
    </>
  )
}
