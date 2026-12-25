import { useState } from 'react'
import PastoralForm from '../components/PastoralForm.jsx'
import PrayerWall from '../components/PrayerWall.jsx'
import { PageHero, Section } from '../components/Layout.jsx'
import { t } from '../i18n/index.jsx'

const CATEGORIES = [
  { value: 'sante', label: 'Santé' },
  { value: 'famille', label: 'Famille' },
  { value: 'travail', label: 'Travail' },
  { value: 'etudes', label: 'Études' },
  { value: 'deuil', label: 'Deuil' },
  { value: 'conversion', label: 'Conversion' },
  { value: 'action_de_grace', label: 'Action de grâce' },
  { value: 'autre', label: 'Autre' },
]

export default function Priere() {
  const [reloadKey, setReloadKey] = useState(0)

  return (
    <>
      <PageHero kicker={t("Confier")} title={t("Je demande une prière")}>
        {t("Confiez votre intention à la prière de la communauté. Vous choisissez : visible sur le mur de prière, ou réservée aux prêtres de la paroisse.")}
      </PageHero>

      <Section>
        <div className="mx-auto max-w-2xl">
          <PastoralForm
            endpoint="/intentions/"
            submitLabel={t("Confier cette intention à la prière")}
            successTitle={t("Intention reçue dans la prière")}
            successText={t("Merci. Si vous l’avez rendue visible, elle apparaît maintenant sur le mur de prière ci-dessous.")}
            notice={t("Ne mentionnez que ce que vous souhaitez partager. Évitez les noms complets et les détails de santé sur le mur public.")}
            sensitiveNotice={false}
            onSent={() => setReloadKey((k) => k + 1)}
            toPayload={(f) => ({ author_name: f.prenom, category: f.categorie, text: f.intention, is_public: f.publique })}
            fields={[
              { name: 'prenom', label: 'Prénom (facultatif)' },
              { name: 'categorie', label: 'Catégorie', type: 'select', required: true, options: CATEGORIES },
              { name: 'intention', label: 'Intention de prière', type: 'textarea', required: true, rows: 6 },
              {
                name: 'publique',
                type: 'checkbox',
                defaultChecked: true,
                label: 'Afficher mon intention sur le mur de prière',
                help: 'Décochez pour qu’elle ne soit lue que par les prêtres de la paroisse.',
              },
            ]}
          />
        </div>
      </Section>

      <Section tone="stone" eyebrow={t("Communion")} title={t("Le mur de prière")}>
        <p className="mb-6 max-w-2xl text-muted">
          {t("Les intentions partagées par les fidèles. Prenez un instant pour prier avec eux. Les prêtres veillent sur ce mur et retirent ce qui n’y a pas sa place.")}
        </p>
        <PrayerWall reloadKey={reloadKey} />
      </Section>
    </>
  )
}
