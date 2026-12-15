import Link from 'next/link';
import type { Metadata } from 'next';
import { Mountain, ArrowRight, Compass, Trophy } from 'lucide-react';
import racesData from '@/data/races.json';
import { Race } from '@/lib/types';
import RaceCard from '@/components/RaceCard';
import styles from './HubPage.module.css';

export const metadata: Metadata = {
  title: 'Calendrier Trail Vaucluse 2027 : Tous les Trails du 84 (Ventoux, Luberon, Dentelles)',
  description:
    'Calendrier complet des trails et courses nature en Vaucluse (84) pour 2027 : Mont Ventoux, Luberon, Dentelles de Montmirail et Monts de Vaucluse. Dates, dénivelés, parcours et inscriptions directes.',
  keywords: [
    'trail vaucluse',
    'trail vaucluse 2027',
    'calendrier trail vaucluse',
    'calendrier trail 84',
    'trail mont ventoux',
    'trail luberon',
    'trail dentelles de montmirail',
    'course nature vaucluse',
    'ultra trail vaucluse',
  ],
  alternates: {
    canonical: 'https://runvaucluse.fr/trail-vaucluse/',
  },
  openGraph: {
    title: 'Calendrier Trail Vaucluse 2027 : Tous les Trails du 84 | RunVaucluse',
    description:
      'Retrouvez tous les trails et courses nature en Vaucluse (84) : Mont Ventoux, Luberon, Dentelles de Montmirail, dates, D+ et inscriptions.',
    url: 'https://runvaucluse.fr/trail-vaucluse/',
    siteName: 'RunVaucluse',
    locale: 'fr_FR',
    type: 'website',
  },
};

const TRAIL_TYPES = new Set(['Trail', 'Course nature', 'Trail urbain', 'Urban Trail', 'Course en montagne']);

const FAQ_ITEMS = [
  {
    q: 'Quels sont les plus beaux trails du Vaucluse (84) en 2027 ?',
    a: "Parmi les rendez-vous incontournables figurent le Grand Raid Ventoux par UTMB (Malaucène), le Trail de Beaumes-de-Venise, la Traversée des Dentelles de Gigondas, le Trail du Grand Luberon, Terra Ventoux à Mormoiron, le Trail des Sentiers du Paty (Caromb), La Luberun (La Bastide-des-Jourdans), le Trail des Monts de Vaucluse (Saumane) et les Calades de Vaugines.",
  },
  {
    q: 'Quelle est la meilleure période pour courir un trail en Vaucluse ?',
    a: "Le printemps (février à juin) et l'automne (septembre à novembre) concentrent la majorité des trails du 84, avec des températures idéales sur les crêtes du Luberon, dans les Dentelles et sur les contreforts du Mont Ventoux. L'été propose des formats nocturnes ou d'altitude comme la Montée du Ventoux et Ventoux by Night.",
  },
  {
    q: 'Comment s’inscrire aux trails du Vaucluse ?',
    a: "Chaque fiche course sur RunVaucluse renvoie directement vers la plateforme officielle d'inscription (Njuko, JF-Chronotrail, Nikrome, KMS, PointCourse, Sports'n Connect ou Finishers), avec les distances, dénivelés positifs et horaires de départ.",
  },
];

export default function TrailVauclusePage() {
  const today = new Date().toISOString().slice(0, 10);
  const trailRaces = (racesData as Race[])
    .filter((r) => !r.is_cancelled && TRAIL_TYPES.has(r.type) && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  const pureTrailsCount = trailRaces.filter((r) => r.type === 'Trail' || r.type === 'Course en montagne').length;
  const natureCount = trailRaces.filter((r) => r.type === 'Course nature').length;

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Calendrier Trail Vaucluse 2027',
    description: 'Liste officielle des trails et courses nature à venir dans le département du Vaucluse (84).',
    numberOfItems: trailRaces.length,
    itemListElement: trailRaces.slice(0, 40).map((race, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: `${race.name} (${race.city})`,
      url: `https://runvaucluse.fr/race/${race.slug}/`,
    })),
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <div className="container">
        <header className={styles.hero}>
          <nav className={styles.breadcrumb} aria-label="Fil d'Ariane">
            <Link href="/">Accueil</Link>
            <span>/</span>
            <span>Trail Vaucluse</span>
          </nav>

          <span className={styles.eyebrow}>
            <Mountain size={14} />
            GUIDE &amp; CALENDRIER OFFICIEL 84
          </span>

          <h1 className={styles.title}>Calendrier Trail Vaucluse 2027</h1>

          <p className={styles.lead}>
            Tous les <strong>trails, courses nature et courses de montagne en Vaucluse (84)</strong> réunis au même endroit :
            du Géant de Provence (Mont Ventoux) aux sentiers calcaires du Luberon, des Dentelles de Montmirail et des Monts de
            Vaucluse. Dates officielles, dénivelés positifs (D+) et liens directs d&apos;inscription.
          </p>

          <div className={styles.statsRow}>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{trailRaces.length}</span>
              <span className={styles.statLbl}>Épreuves à venir</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{pureTrailsCount}</span>
              <span className={styles.statLbl}>Trails &amp; Montagne</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{natureCount}</span>
              <span className={styles.statLbl}>Courses Nature</span>
            </div>
          </div>

          <div className={styles.hubLinks}>
            <Link href="/courses-route-vaucluse/" className={styles.hubLink}>
              Courses sur route (10 km, Semi, Marathon) <ArrowRight size={14} />
            </Link>
            <Link href="/explorer/" className={styles.hubLink}>
              <Compass size={14} /> Traces GPX Trail du 84
            </Link>
            <Link href="/shoe-finder/" className={styles.hubLink}>
              Trouver mes chaussures de trail <ArrowRight size={14} />
            </Link>
            <Link href="/resultats/" className={styles.hubLink}>
              <Trophy size={14} /> Résultats officiels
            </Link>
          </div>
        </header>

        <section aria-label="Liste des trails en Vaucluse">
          <h2 className={styles.sectionHeading}>Prochains Trails &amp; Courses Nature ({trailRaces.length})</h2>
          <div className={styles.grid}>
            {trailRaces.map((race, idx) => (
              <RaceCard key={race.id} race={race} index={Math.min(idx, 8)} />
            ))}
          </div>
        </section>

        <section className={styles.editorialSection}>
          <h2 className={styles.sectionHeading}>Les 4 grands massifs trail du Vaucluse</h2>
          <div className={styles.editorialGrid}>
            <div className={styles.editorialCard}>
              <h3>🏔️ Mont Ventoux &amp; Contreforts</h3>
              <p>
                De Bédoin à Malaucène et Sault : du D+ massif, des pierriers techniques et des formats mythiques comme le
                Grand Raid Ventoux par UTMB, le Trail du Ventouret, Ventoux by Night ou les Jas du Ventoux.
              </p>
            </div>
            <div className={styles.editorialCard}>
              <h3>🌿 Grand &amp; Petit Luberon</h3>
              <p>
                Monotraces provençaux, forêts de cèdres et villages perchés : Trail du Grand Luberon, La Luberun à La
                Bastide-des-Jourdans, Calades de Vaugines, Trail Nocturne de Bonnieux ou Course des Falaises à Joucas.
              </p>
            </div>
            <div className={styles.editorialCard}>
              <h3>🍇 Dentelles de Montmirail</h3>
              <p>
                Crêtes dentelées et vignobles AOC : Trail de Beaumes-de-Venise (TBV), Traversée des Dentelles de Gigondas et
                Trail AOC Châteauneuf-du-Pape pour des profils nerveux et panoramiques.
              </p>
            </div>
            <div className={styles.editorialCard}>
              <h3>🪨 Monts de Vaucluse &amp; Ocres</h3>
              <p>
                Combes sauvages, bories et carrières d&apos;ocre : Trail des Monts de Vaucluse (Saumane), Trail de
                Fontaine-de-Vaucluse, Terra Ventoux à Mormoiron, Trail de Saint-Didier et Trail des Sentiers du Paty.
              </p>
            </div>
          </div>
        </section>

        <section className={styles.editorialSection}>
          <h2 className={styles.sectionHeading}>Questions fréquentes — Trail Vaucluse</h2>
          <div className={styles.faqList}>
            {FAQ_ITEMS.map((item) => (
              <div key={item.q} className={styles.faqItem}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
