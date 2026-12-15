'use client';

import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import shoesData from '@/data/shoes.json';
import styles from './RaceShoeQuickPick.module.css';

interface ShoeEntry {
  id: string;
  name: string;
  brand: string;
  type: string;
  hasPlate?: boolean;
  price?: number;
  image?: string;
  externalUrl?: string;
}

interface RaceShoeQuickPickProps {
  raceSlug: string;
  raceName: string;
  raceType: string;
  raceDistances?: string;
}

function ensureAffiliateTag(url: string): string {
  if (!url) return 'https://top4running.fr/?a_box=sc3esau3';
  if (url.includes('a_box=sc3esau3')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}a_box=sc3esau3`;
}

export default function RaceShoeQuickPick({
  raceSlug,
  raceName,
  raceType,
  raceDistances,
}: RaceShoeQuickPickProps) {
  const isTrail = /trail|nature|montagne/i.test(raceType);
  const isFastRoad = !isTrail && /marathon|semi|10\s*km|5\s*km|route/i.test(`${raceName} ${raceDistances || ''}`);

  // Filter by terrain and sort by name descending (rule: favor latest model versions)
  const pool = (shoesData as ShoeEntry[])
    .filter((s) => Boolean(s.image && s.externalUrl && s.price && s.price > 0))
    .filter((s) => (isTrail ? s.type === 'Trail' : s.type === 'Route'))
    .sort((a, b) => b.name.localeCompare(a.name, 'fr', { numeric: true }));

  // Prefer carbon/plated models for fast road races, diversify brands for better conversion
  const prioritized = isFastRoad
    ? [...pool.filter((s) => s.hasPlate), ...pool.filter((s) => !s.hasPlate)]
    : pool;

  const picks: ShoeEntry[] = [];
  const usedBrands = new Set<string>();
  for (const shoe of prioritized) {
    if (picks.length >= 3) break;
    if (!usedBrands.has(shoe.brand)) {
      usedBrands.add(shoe.brand);
      picks.push(shoe);
    }
  }
  for (const shoe of prioritized) {
    if (picks.length >= 3) break;
    if (!picks.some((p) => p.id === shoe.id)) {
      picks.push(shoe);
    }
  }

  if (picks.length === 0) return null;

  const handleAffiliateClick = (shoe: ShoeEntry) => {
    if (typeof window !== 'undefined' && typeof (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag === 'function') {
      (window as unknown as { gtag: (...args: unknown[]) => void }).gtag('event', 'click_affiliation_top4running', {
        shoe_name: `${shoe.brand} ${shoe.name}`,
        race_slug: raceSlug,
        placement: 'race_quickpick',
      });
    }
  };

  return (
    <aside className={styles.wrapper} aria-label="Sélection chaussures recommandées pour cette course">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.eyebrow}>
            <Sparkles size={11} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }} />
            SÉLECTION {isTrail ? 'TRAIL & NATURE' : 'ROUTE & PERF'}
          </span>
          <h3 className={styles.title}>
            Quelles chaussures pour {raceName} ?
          </h3>
        </div>
        <Link href="/shoe-finder/" className={styles.finderLink}>
          Scanner complet →
        </Link>
      </div>

      <div className={styles.grid}>
        {picks.map((shoe) => (
          <a
            key={shoe.id}
            href={ensureAffiliateTag(shoe.externalUrl || '')}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={styles.card}
            onClick={() => handleAffiliateClick(shoe)}
          >
            <div className={styles.imgBox}>
              <img
                src={shoe.image}
                alt={`${shoe.brand} ${shoe.name}`}
                className={styles.img}
                loading="lazy"
              />
            </div>
            <div className={styles.info}>
              <div className={styles.brand}>{shoe.brand}</div>
              <div className={styles.name}>{shoe.name}</div>
              <div className={styles.footer}>
                <span className={styles.price}>{Math.round(shoe.price || 0)} €</span>
                <span className={styles.cta}>
                  Voir <ArrowUpRight size={11} />
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </aside>
  );
}
