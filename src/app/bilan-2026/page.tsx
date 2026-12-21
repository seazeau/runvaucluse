import { Suspense } from 'react';
import type { Metadata } from 'next';
import Bilan2026Client from './Bilan2026Client';

export const metadata: Metadata = {
  title: 'Mon Bilan Running 2026 (Carte Récap Story) | RunVaucluse',
  description:
    'Génère gratuitement ta carte récap de la saison running & trail 2026 dans le Vaucluse (84) : nombre de courses, kilomètres cumulés, meilleur classement et top courses à partager en Story Instagram.',
  keywords: [
    'bilan running 2026 vaucluse',
    'runvaucluse wrapped 2026',
    'carte recap coureur vaucluse',
    'statistiques courses vaucluse 2026',
    'wall of fame runvaucluse',
  ],
  alternates: {
    canonical: 'https://runvaucluse.fr/bilan-2026/',
  },
  openGraph: {
    title: 'Mon Bilan 2026 RunVaucluse — Génère ta carte Story !',
    description:
      'Tape ton nom parmi 27 900+ coureurs du Vaucluse et télécharge ta carte récap 2026 prête pour Instagram Stories.',
    url: 'https://runvaucluse.fr/bilan-2026/',
    siteName: 'RunVaucluse',
    locale: 'fr_FR',
    type: 'website',
  },
};

export default function Bilan2026Page() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0c0c0e' }} />}>
      <Bilan2026Client />
    </Suspense>
  );
}
