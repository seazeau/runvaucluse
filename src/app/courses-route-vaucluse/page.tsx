import Link from 'next/link';
import type { Metadata } from 'next';
import { Timer, ArrowRight, Award, Trophy } from 'lucide-react';
import racesData from '@/data/races.json';
import { Race } from '@/lib/types';
import RaceCard from '@/components/RaceCard';
import styles from '../trail-vaucluse/HubPage.module.css';

export const metadata: Metadata = {
  title: 'Courses sur Route en Vaucluse 2027 : 10 km FFA, Semi-Marathons & Marathons (84)',
  description:
    'Calendrier officiel des courses sur route en Vaucluse (84) en 2027 : 10 km rapides qualificatifs FFA, Semi-Marathons (Avignon, Cavaillon, Ventoux, Nesque) et Marathons. Dates, parcours et inscriptions.',
  keywords: [
    'course sur route vaucluse',
    '10 km vaucluse 2027',
    'semi marathon vaucluse',
    'marathon vaucluse 2027',
    'courses ffa vaucluse',
    'calendrier course a pied 84',
    'challenge vauclusien',
  ],
  alternates: {
    canonical: 'https://runvaucluse.fr/courses-route-vaucluse/',
  },
  openGraph: {
    title: 'Courses sur Route en Vaucluse 2027 : 10 km, Semi & Marathon | RunVaucluse',
    description:
      'Tous les 10 km FFA, Semi-Marathons et Marathons en Vaucluse (84) pour 2027 : dates officielles, parcours et inscriptions en ligne.',
    url: 'https://runvaucluse.fr/courses-route-vaucluse/',
    siteName: 'RunVaucluse',
    locale: 'fr_FR',
    type: 'website',
  },
};

const ROAD_TYPES = new Set(['Course sur route FFA', 'Course festive & sur route', 'Course solidaire']);

const FAQ_ITEMS = [
  {
    q: 'Quels sont les 10 km les plus rapides du Vaucluse pour battre son record ?',
    a: "Pour viser un chrono officiel ou une qualification FFA, les 10 km d'Althen-des-Paluds, les 10 km de la Durance (Montfavet), la Course de la Cité des Papes (Avignon), la Rose Pontétienne et le 10 km de Cavaillon offrent des tracés roulants et mesurés.",
  },
  {
    q: 'Quels marathons et semi-marathons ont lieu en Vaucluse en 2027 ?',
    a: "La saison 2027 propose notamment le Marathon & Semi-Marathon d'Avignon (14 mars), le Semi-Marathon de Cavaillon (4 avril), le Semi-Marathon des Gorges de la Nesque (9 mai), le Semi-Marathon des 3C à Courthézon (16 mai), le Semi-Marathon du Mont Ventoux Kookabarra (4 juillet) et le Marathon des Terroirs du Ventoux à Mazan (23–24 octobre).",
  },
  {
    q: 'Qu’est-ce que le Challenge Vauclusien ?',
    a: "Le Challenge Vauclusien (CV) regroupe plusieurs courses hors-stade emblématiques du département tout au long de l'année et récompense la régularité et les performances des coureurs du 84.",
  },
];

export default function CoursesRouteVauclusePage() {
  const today = new Date().toISOString().slice(0, 10);
  const roadRaces = (racesData as Race[])
    .filter((r) => !r.is_cancelled && ROAD_TYPES.has(r.type) && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  const ffaCount = roadRaces.filter((r) => r.type === 'Course sur route FFA').length;
  const semiMarathonCount = roadRaces.filter((r) =>
    /semi|marathon|21[,.]1|42[,.]2/i.test(`${r.name} ${r.distances}`)
  ).length;

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Courses sur Route en Vaucluse 2027',
    description: 'Calendrier officiel des 10 km, semi-marathons et marathons sur route dans le Vaucluse (84).',
    numberOfItems: roadRaces.length,
    itemListElement: roadRaces.slice(0, 40).map((race, idx) => ({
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
            <span>Courses sur route Vaucluse</span>
          </nav>

          <span className={styles.eyebrow}>
            <Timer size={14} />
            ROUTE FFA • 10 KM • SEMI • MARATHON
          </span>

          <h1 className={styles.title}>Courses sur Route en Vaucluse 2027</h1>

          <p className={styles.lead}>
            Retrouvez toutes les <strong>courses sur route officielles du Vaucluse (84)</strong> : 5 km et 10 km rapides
            qualificatifs FFA, semi-marathons emblématiques et marathons du département. Dates, labels, distances et liens
            directs d&apos;inscription.
          </p>

          <div className={styles.statsRow}>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{roadRaces.length}</span>
              <span className={styles.statLbl}>Courses sur route</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{ffaCount}</span>
              <span className={styles.statLbl}>Épreuves Route FFA</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statVal}>{semiMarathonCount}</span>
              <span className={styles.statLbl}>Semi &amp; Marathons</span>
            </div>
          </div>

          <div className={styles.hubLinks}>
            <Link href="/trail-vaucluse/" className={styles.hubLink}>
              Calendrier Trail Vaucluse 2027 <ArrowRight size={14} />
            </Link>
            <Link href="/records/" className={styles.hubLink}>
              <Award size={14} /> Records &amp; Bilans 84
            </Link>
            <Link href="/shoe-finder/" className={styles.hubLink}>
              Trouver mes chaussures route / carbone <ArrowRight size={14} />
            </Link>
            <Link href="/resultats/" className={styles.hubLink}>
              <Trophy size={14} /> Résultats officiels
            </Link>
          </div>
        </header>

        <section aria-label="Liste des courses sur route en Vaucluse">
          <h2 className={styles.sectionHeading}>Prochaines Courses sur Route ({roadRaces.length})</h2>
          <div className={styles.grid}>
            {roadRaces.map((race, idx) => (
              <RaceCard key={race.id} race={race} index={Math.min(idx, 8)} />
            ))}
          </div>
        </section>

        <section className={styles.editorialSection}>
          <h2 className={styles.sectionHeading}>Bien choisir sa course sur route dans le 84</h2>
          <div className={styles.editorialGrid}>
            <div className={styles.editorialCard}>
              <h3>⚡ 5 km &amp; 10 km rapides (FFA)</h3>
              <p>
                Idéaux pour valider un chrono officiel ou une qualification aux Championnats de France : Althen-des-Paluds,
                10 km de la Durance, Cité des Papes à Avignon, La Rose Pontétienne ou encore la Foulée des Félibres.
              </p>
            </div>
            <div className={styles.editorialCard}>
              <h3>🏅 Semi-Marathons du Vaucluse</h3>
              <p>
                Du profil roulant (Avignon, Cavaillon, Courthézon) au défi mythique de montagne (Semi-Marathon du Mont
                Ventoux Kookabarra, Semi des Gorges de la Nesque), le 84 couvre tous les terrains.
              </p>
            </div>
            <div className={styles.editorialCard}>
              <h3>🔥 Marathons 2027</h3>
              <p>
                Deux grands rendez-vous en 2027 : le Marathon d&apos;Avignon (14 mars, tracé rapide au cœur de la Cité des
                Papes) et la 1ère édition du Marathon des Terroirs du Ventoux à Mazan (23–24 octobre).
              </p>
            </div>
          </div>
        </section>

        <section className={styles.editorialSection}>
          <h2 className={styles.sectionHeading}>Questions fréquentes — Courses sur route 84</h2>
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
