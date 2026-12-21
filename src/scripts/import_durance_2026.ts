import vm from 'vm';
import db from '../lib/db';

interface ParsedResult {
  race_slug: string;
  event_name: string;
  rank_overall: number;
  bib: string;
  name: string;
  rank_sex: string;
  rank_cat: string;
  time: string;
  speed: string | null;
  club: string | null;
  podium: string | null;
  race_date: string;
}

function stripHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeClub(raw: string): string | null {
  const c = raw.trim();
  if (!c || /^non\s*licenci/i.test(c) || c === '-' || c.toLowerCase() === 'nl') return null;
  return c;
}

function normalizeSpeed(raw: string): string | null {
  const s = raw.trim();
  if (!s || s === '-') return null;
  if (/km\/?h/i.test(s)) return s;
  return `${s} km/h`;
}

async function fetchChronospheresRace(
  url: string,
  raceSlug: string,
  eventName: string,
  raceDate: string
): Promise<ParsedResult[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const html = await res.text();

  const headMatch = html.match(/var\s+dataSet_head\s*=\s*(\[[\s\S]*?\]);/);
  const dataMatch = html.match(/var\s+dataSet\s*=\s*(\[[\s\S]*?\]);/);
  if (!dataMatch) {
    throw new Error(`Could not find var dataSet in ${url}`);
  }

  const heads: string[] = headMatch
    ? (vm.runInNewContext(headMatch[1], {}) as { title: string }[]).map((h) =>
        h.title.replace(/^\uFEFF/, '').trim().toLowerCase()
      )
    : [];
  const rows = vm.runInNewContext(dataMatch[1], {}) as unknown[][];

  const idxPlace = heads.findIndex((h) => h.includes('place') || h.includes('clt'));
  const idxBib = heads.findIndex((h) => h.includes('doss'));
  const idxName = heads.findIndex((h) => h.includes('nom'));
  const idxSex = heads.findIndex((h) => h.includes('m/f') || h.includes('sexe'));
  const idxCat = heads.findIndex((h) => h.includes('cat'));
  const idxClub = heads.findIndex((h) => h.includes('club'));
  const idxTime = heads.findIndex((h) => h.includes('temps officiel'));
  const idxRealTime = heads.findIndex((h) => h.includes('temps réel') || h.includes('temps reel'));
  const idxSpeed = heads.findIndex((h) => h.includes('vitesse') || h.includes('moy'));

  const sexCounts: Record<string, number> = {};
  const catCounts: Record<string, number> = {};
  const results: ParsedResult[] = [];

  for (const row of rows) {
    const rankStr = stripHtml(row[idxPlace >= 0 ? idxPlace : 0]);
    const rank = parseInt(rankStr, 10);
    if (isNaN(rank)) continue;

    const bib = stripHtml(row[idxBib >= 0 ? idxBib : 1]);
    const name = stripHtml(row[idxName >= 0 ? idxName : 2]);
    const rawSex = stripHtml(row[idxSex >= 0 ? idxSex : 3]).toUpperCase();
    const sex = rawSex.startsWith('F') ? 'F' : rawSex.startsWith('M') || rawSex.startsWith('H') ? 'M' : rawSex || 'M';
    const rawCat = stripHtml(row[idxCat >= 0 ? idxCat : 4]).toUpperCase();
    const club = normalizeClub(stripHtml(row[idxClub >= 0 ? idxClub : 5]));
    const time =
      stripHtml(row[idxTime >= 0 ? idxTime : 6]) ||
      (idxRealTime >= 0 ? stripHtml(row[idxRealTime]) : '');
    const speed = idxSpeed >= 0 ? normalizeSpeed(stripHtml(row[idxSpeed])) : null;

    sexCounts[sex] = (sexCounts[sex] || 0) + 1;
    const catKey = rawCat || 'NC';
    catCounts[catKey] = (catCounts[catKey] || 0) + 1;

    const rankSex = `${sexCounts[sex]}.(${sex})`;
    const rankCat = `${catCounts[catKey]}.(${catKey})`;
    const podium = rank <= 3 ? 'SCR' : catCounts[catKey] === 1 ? 'CATEG' : null;

    results.push({
      race_slug: raceSlug,
      event_name: eventName,
      rank_overall: rank,
      bib,
      name,
      rank_sex: rankSex,
      rank_cat: rankCat,
      time,
      speed,
      club,
      podium,
      race_date: raceDate,
    });
  }

  return results;
}

async function main() {
  const slug = '10-km-de-la-durance-montfavet';
  const raceDate = '2026-12-20';
  console.log(`Starting Chronospheres import for ${slug} (${raceDate})...`);

  const jobs = [
    {
      url: 'https://chronospheres.fr/evenements/detail_resultats/10km-de-la-Durance-2026-1499/6611',
      event: '5 km',
    },
    {
      url: 'https://chronospheres.fr/evenements/detail_resultats/10km-de-la-Durance-2026-1499/6612',
      event: '10 km',
    },
  ];

  const allResults: ParsedResult[] = [];
  for (const job of jobs) {
    const res = await fetchChronospheresRace(job.url, slug, job.event, raceDate);
    const maxRank = res.length > 0 ? res[res.length - 1].rank_overall : 0;
    console.log(
      `✓ ${job.event}: ${res.length} classés (dernier rang: ${maxRank}) | 1er: ${res[0]?.name} (${res[0]?.time}) [${res[0]?.club || 'NL'}]`
    );
    allResults.push(...res);
  }

  if (allResults.length === 0) {
    throw new Error('No results parsed — aborting DB write.');
  }

  db.pragma('foreign_keys = OFF');
  db.prepare('DELETE FROM results WHERE race_slug = ?').run(slug);

  const stmt = db.prepare(`
    INSERT INTO results (race_slug, event_name, rank_overall, bib, name, rank_sex, rank_cat, time, speed, club, podium, race_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((data: ParsedResult[]) => {
    for (const r of data) {
      stmt.run(
        r.race_slug,
        r.event_name,
        r.rank_overall,
        r.bib,
        r.name,
        r.rank_sex,
        r.rank_cat,
        r.time,
        r.speed,
        r.club,
        r.podium,
        r.race_date
      );
    }
  });

  insertMany(allResults);
  db.pragma('wal_checkpoint(TRUNCATE)');
  console.log(`\n✅ Base SQLite mise à jour avec ${allResults.length} résultats pour ${slug} !`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
