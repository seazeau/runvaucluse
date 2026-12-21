'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toPng } from 'html-to-image';
import { Search, Download, Share2, X, Sparkles, User, Link2, Check } from 'lucide-react';
import styles from './Bilan2026.module.css';

interface RaceEntry {
  rn: string;
  en: string;
  ro: number | string;
  t: string;
  d: string;
  slug: string;
  club?: string;
  cat?: string;
}

interface RunnerData {
  n: string;
  s: string;
  r: RaceEntry[];
  club?: string;
  count: number;
  wins: number;
}

type ThemeKey = 'noir' | 'ocre' | 'neon';
type FormatKey = 'story' | 'post';

function parseDistanceKm(eventName: string): number {
  if (!eventName) return 10;
  const normalized = eventName.replace(',', '.');
  const match = normalized.match(/(\d+(\.\d+)?)\s*k/i);
  if (match) return parseFloat(match[1]);
  const numMatch = normalized.match(/(\d+(\.\d+)?)/);
  if (numMatch) {
    const val = parseFloat(numMatch[1]);
    return val > 0 && val <= 170 ? val : 10;
  }
  return 10;
}

function parseTimeSeconds(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.split('.')[0].trim();
  const parts = clean.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function formatTotalDuration(totalSec: number): string {
  if (totalSec <= 0) return '—';
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h === 0) return `${m} min`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export default function Bilan2026Client() {
  const searchParams = useSearchParams();
  const [runners, setRunners] = useState<RunnerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<RunnerData | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [theme, setTheme] = useState<ThemeKey>('noir');
  const [format, setFormat] = useState<FormatKey>('story');
  const [isExporting, setIsExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/data/wall-of-fame.json?v=20261221')
      .then((res) => res.json())
      .then((data: RunnerData[]) => {
        setRunners(data);
        const paramSlug = searchParams.get('c');
        if (paramSlug) {
          const found = data.find((r) => r.s === paramSlug);
          if (found) {
            setSelected(found);
            setQuery(found.n);
          }
        } else if (data.length > 0) {
          // Default showcase runner so the user sees the card immediately
          setSelected(data[0]);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [searchParams]);

  const matches = useMemo(() => {
    const q = normalizeSearch(query);
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const results: RunnerData[] = [];
    for (const r of runners) {
      const hay = normalizeSearch(`${r.n} ${r.club || ''}`);
      if (tokens.every((t) => hay.includes(t))) {
        results.push(r);
        if (results.length >= 12) break;
      }
    }
    return results;
  }, [query, runners]);

  const stats = useMemo(() => {
    if (!selected) return null;
    let totalKm = 0;
    let totalSec = 0;
    let bestRank = 999999;
    let podiums = 0;
    let hasVentoux = false;

    for (const r of selected.r) {
      totalKm += parseDistanceKm(r.en);
      totalSec += parseTimeSeconds(r.t);
      const rk = typeof r.ro === 'number' ? r.ro : parseInt(String(r.ro), 10);
      if (!Number.isNaN(rk) && rk > 0) {
        if (rk < bestRank) bestRank = rk;
        if (rk <= 3) podiums++;
      }
      if (/ventoux|bédoin|bedoin|malauc/i.test(r.rn)) {
        hasVentoux = true;
      }
    }

    const rankIndex = runners.findIndex((x) => x.s === selected.s);
    const rank84 = rankIndex >= 0 ? rankIndex + 1 : 1;
    const pct = runners.length > 0 ? Math.max(1, Math.ceil((rank84 / runners.length) * 100)) : 1;

    let archetype = 'FINISHER VAUCLUSE 2026';
    if (selected.wins >= 1) archetype = '🏆 VAINQUEUR DU 84';
    else if (podiums >= 1) archetype = '🥇 MACHINE À PODIUMS';
    else if (selected.count >= 10) archetype = '🔥 INFATIGABLE DU 84';
    else if (totalKm >= 100) archetype = '🏔️ AVALEUR DE KILOMÈTRES';
    else if (hasVentoux) archetype = '⛰️ DOMPTEUR DU VENTOUX';
    else if (selected.count >= 4) archetype = '⚡ RÉGULIER DU VAUCLUSE';

    const maxRacesToShow = format === 'story' ? 5 : 3;
    const topRaces = selected.r.slice(0, maxRacesToShow);

    return {
      totalKm: Math.round(totalKm),
      totalDuration: formatTotalDuration(totalSec),
      bestRank: bestRank < 999999 ? `#${bestRank}` : '—',
      podiums,
      rank84,
      pct,
      archetype,
      topRaces,
    };
  }, [selected, runners, format]);

  const handleSelectRunner = (runner: RunnerData) => {
    setSelected(runner);
    setQuery(runner.n);
    setShowDropdown(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('c', runner.s);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || !selected) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 3 });
      const link = document.createElement('a');
      link.download = `runvaucluse-bilan-2026-${selected.s}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!cardRef.current || !selected || !stats) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 3 });
      if (navigator.share && navigator.canShare) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `bilan-2026-${selected.s}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Mon Bilan 2026 RunVaucluse — ${selected.n}`,
            text: `${selected.count} courses et ${stats.totalKm} km en compétition dans le Vaucluse en 2026 ! Fais ta carte sur runvaucluse.fr/bilan-2026 #RunVaucluse`,
          });
          return;
        }
      }
      await handleDownload();
    } catch {
      await handleDownload();
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyLink = () => {
    if (!selected || typeof window === 'undefined') return;
    const shareUrl = `https://runvaucluse.fr/bilan-2026/?c=${selected.s}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const themeClass =
    theme === 'noir' ? styles.themeNoir : theme === 'ocre' ? styles.themeOcre : styles.themeNeon;

  return (
    <main className={styles.page}>
      <div className="container">
        <header className={styles.hero}>
          <span className={styles.eyebrow}>
            <Sparkles size={13} />
            RUNVAUCLUSE WRAPPED • SAISON 2026
          </span>
          <h1 className={styles.title}>
            TA CARTE RÉCAP <span className={styles.titleAccent}>2026</span>
          </h1>
          <p className={styles.subtitle}>
            Tape ton nom parmi nos <strong>{runners.length > 0 ? runners.length.toLocaleString('fr-FR') : '27 900+'} coureurs du Vaucluse</strong> et télécharge ta carte Story Instagram officielle en 1 clic.
          </p>
        </header>

        {/* SEARCH BAR */}
        <div className={styles.searchSection}>
          <div className={styles.searchInputWrap}>
            <Search size={20} color="#ff5c1a" />
            <input
              type="text"
              className={styles.searchInput}
              placeholder={loading ? 'Chargement des 27 900 coureurs...' : 'Tape ton nom ou prénom (ex: Dupont)...'}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
            />
            {query && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => {
                  setQuery('');
                  setShowDropdown(false);
                }}
                aria-label="Effacer la recherche"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {showDropdown && matches.length > 0 && (
            <div className={styles.dropdown}>
              {matches.map((r) => (
                <button
                  key={r.s}
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => handleSelectRunner(r)}
                >
                  <div>
                    <div className={styles.dropdownName}>{r.n}</div>
                    {r.club && <div className={styles.dropdownClub}>{r.club}</div>}
                  </div>
                  <span className={styles.dropdownCount}>
                    {r.count} {r.count > 1 ? 'courses' : 'course'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {runners.length >= 3 && (
            <div className={styles.examplesRow}>
              <span>Exemples :</span>
              {runners.slice(0, 3).map((ex) => (
                <button
                  key={ex.s}
                  type="button"
                  className={styles.exampleBtn}
                  onClick={() => handleSelectRunner(ex)}
                >
                  {ex.n} ({ex.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* GENERATOR WORKSPACE */}
        {selected && stats && (
          <div className={styles.workspace}>
            {/* LEFT CONTROLS */}
            <aside className={styles.controlsPanel}>
              <div className={styles.controlGroup}>
                <span className={styles.controlLabel}>1. THÈME VISUEL</span>
                <div className={styles.themeGrid}>
                  <button
                    type="button"
                    className={`${styles.themeBtn} ${theme === 'noir' ? styles.themeBtnActive : ''}`}
                    onClick={() => setTheme('noir')}
                  >
                    <span
                      className={styles.swatch}
                      style={{ background: 'linear-gradient(135deg, #0b0b0d 55%, #ff5c1a 100%)' }}
                    />
                    <span>Noir &amp; Feu</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.themeBtn} ${theme === 'ocre' ? styles.themeBtnActive : ''}`}
                    onClick={() => setTheme('ocre')}
                  >
                    <span
                      className={styles.swatch}
                      style={{ background: 'linear-gradient(135deg, #c85c34 40%, #ffd166 100%)' }}
                    />
                    <span>Ventoux</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.themeBtn} ${theme === 'neon' ? styles.themeBtnActive : ''}`}
                    onClick={() => setTheme('neon')}
                  >
                    <span
                      className={styles.swatch}
                      style={{ background: 'linear-gradient(135deg, #060913 45%, #38bdf8 100%)' }}
                    />
                    <span>Night Trail</span>
                  </button>
                </div>
              </div>

              <div className={styles.controlGroup}>
                <span className={styles.controlLabel}>2. FORMAT</span>
                <div className={styles.formatGrid}>
                  <button
                    type="button"
                    className={`${styles.formatBtn} ${format === 'story' ? styles.formatBtnActive : ''}`}
                    onClick={() => setFormat('story')}
                  >
                    📱 Story (9:16)
                  </button>
                  <button
                    type="button"
                    className={`${styles.formatBtn} ${format === 'post' ? styles.formatBtnActive : ''}`}
                    onClick={() => setFormat('post')}
                  >
                    🖼️ Post (4:5)
                  </button>
                </div>
              </div>

              <div className={styles.controlGroup}>
                <span className={styles.controlLabel}>3. EXPORTER &amp; PARTAGER</span>
                <button
                  type="button"
                  className={styles.actionBtnPrimary}
                  onClick={handleShare}
                  disabled={isExporting}
                >
                  <Share2 size={17} />
                  <span>{isExporting ? 'GÉNÉRATION HD...' : 'PARTAGER EN STORY'}</span>
                </button>
                <button
                  type="button"
                  className={styles.actionBtnSecondary}
                  onClick={handleDownload}
                  disabled={isExporting}
                >
                  <Download size={16} />
                  <span>Télécharger l&apos;image PNG HD</span>
                </button>
                <button
                  type="button"
                  className={styles.actionBtnSecondary}
                  onClick={handleCopyLink}
                >
                  {copiedLink ? <Check size={16} color="#4ade80" /> : <Link2 size={16} />}
                  <span>{copiedLink ? 'Lien copié !' : 'Copier le lien de ma carte'}</span>
                </button>
                <Link href={`/coureur/?c=${selected.s}`} className={styles.actionBtnSecondary}>
                  <User size={16} />
                  <span>Voir mon profil complet</span>
                </Link>
              </div>
            </aside>

            {/* RIGHT LIVE CARD PREVIEW */}
            <div className={styles.previewColumn}>
              <div
                ref={cardRef}
                className={`${styles.wrappedCard} ${themeClass} ${
                  format === 'story' ? styles.formatStory : styles.formatPost
                }`}
              >
                <div>
                  <div className={styles.cardTopBar}>
                    <div className={styles.cardTopLeft}>
                      <span className={styles.cardDot} />
                      <span>RUNVAUCLUSE.FR // WRAPPED</span>
                    </div>
                    <span>BILAN 2026</span>
                  </div>

                  <div className={styles.cardHeader}>
                    <span className={styles.archetypeBadge}>{stats.archetype}</span>
                    <h2 className={styles.runnerName}>{selected.n}</h2>
                    <div className={styles.runnerClub}>
                      {selected.club || 'COUREUR DU VAUCLUSE (84)'} • TOP {stats.pct}% DU 84
                    </div>
                  </div>

                  <div className={styles.statsGrid}>
                    <div className={styles.statTile}>
                      <div className={styles.statTileLabel}>COURSES 2026</div>
                      <div className={styles.statTileVal}>{selected.count}</div>
                      <div className={styles.statTileSub}>Rang #{stats.rank84} du 84</div>
                    </div>
                    <div className={styles.statTile}>
                      <div className={styles.statTileLabel}>KM EN COURSE</div>
                      <div className={styles.statTileVal}>{stats.totalKm} km</div>
                      <div className={styles.statTileSub}>Temps : {stats.totalDuration}</div>
                    </div>
                    <div className={styles.statTile}>
                      <div className={styles.statTileLabel}>MEILLEUR RANG</div>
                      <div className={styles.statTileVal}>{stats.bestRank}</div>
                      <div className={styles.statTileSub}>Classement scratch</div>
                    </div>
                    <div className={styles.statTile}>
                      <div className={styles.statTileLabel}>PODIUMS</div>
                      <div className={styles.statTileVal}>
                        {stats.podiums > 0 ? stats.podiums : selected.wins}
                      </div>
                      <div className={styles.statTileSub}>
                        {selected.wins > 0
                          ? `${selected.wins} victoire${selected.wins > 1 ? 's' : ''}`
                          : 'Top 3 scratch'}
                      </div>
                    </div>
                  </div>

                  <div className={styles.racesBox}>
                    <div className={styles.racesBoxTitle}>
                      MES COURSES MARQUANTES ({selected.r.length})
                    </div>
                    {stats.topRaces.map((r, i) => (
                      <div key={`${r.slug}-${i}`} className={styles.raceRow}>
                        <span className={styles.raceRowName}>
                          {r.rn} ({r.en})
                        </span>
                        <span className={styles.raceRowMeta}>
                          #{r.ro} • {r.t.split('.')[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span>@RUNVAUCLUSE.FR</span>
                  <span className={styles.cardFooterCta}>RUNVAUCLUSE.FR/BILAN-2026</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
