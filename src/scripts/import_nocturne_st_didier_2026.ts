import { PdfReader } from 'pdfreader';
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

async function extractTextFromPdf(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let fullText = '';
    new PdfReader({}).parseFileItems(filePath, (err, item) => {
      if (err) reject(err);
      else if (!item) resolve(fullText);
      else if (item.text) fullText += item.text + ' ';
    });
  });
}

function cleanClub(raw: string): string | null {
  if (!raw) return null;
  let c = raw
    .replace(/Page\s+\d+\/\d+[\s\S]*$/gi, '')
    .replace(/GmCAP[\s\S]*$/gi, '')
    .replace(/I:\d+\s+D:\d+[\s\S]*$/gi, '')
    .replace(/NOCTURNE DE SAINT DIDIER[\s\S]*$/gi, '')
    .trim();
  c = c.replace(/^\[\d+\]\s*/, '').trim();
  if (
    c.toLowerCase() === 'non licencié' ||
    c.toLowerCase() === 'non licencie' ||
    c.toLowerCase() === 'nl' ||
    c.length === 0
  ) {
    return null;
  }
  return c;
}

async function parseRace(
  filePath: string,
  slug: string,
  eventName: string,
  raceDate: string
): Promise<ParsedResult[]> {
  const rawText = await extractTextFromPdf(filePath);
  const headerRe = /Clt\s+Nom\s*-\s*Prénom\s+Doss\.\s+Clt\s+Cat\s+Cat\s+Clt\s+Sx\s+Temps\s+Moy\.\s+Club\s*/gi;
  const firstHeaderMatch = headerRe.exec(rawText);
  let text = firstHeaderMatch ? rawText.slice(firstHeaderMatch.index + firstHeaderMatch[0].length) : rawText;
  text = text.replace(/NOCTURNE DE SAINT DIDIER[\s\S]*?Temps\s+Moy\.\s+Club\s*/gi, ' ');
  text = text.replace(headerRe, ' ');

  const regex =
    /(\d+)\s+(.+?)\s+n°(\d+)\s+(\d+)\s+([A-Za-z0-9]+)\s+(\d+)\s*([MFX])\s+(\d{1,2}:\d{2}:\d{2})\s+(\d+\.\d+)/g;

  let match;
  const matches: Array<{
    rank: number;
    name: string;
    bib: string;
    catRank: string;
    catCode: string;
    sexRankNum: string;
    sexCode: string;
    time: string;
    speed: string;
    index: number;
    endIndex: number;
  }> = [];

  while ((match = regex.exec(text)) !== null) {
    matches.push({
      rank: parseInt(match[1], 10),
      name: match[2].replace(/\s+/g, ' ').trim(),
      bib: match[3],
      catRank: match[4],
      catCode: match[5],
      sexRankNum: match[6],
      sexCode: match[7].toUpperCase(),
      time: match[8],
      speed: match[9],
      index: match.index,
      endIndex: regex.lastIndex,
    });
  }

  const results: ParsedResult[] = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const rawClub = text.substring(
      m.endIndex,
      matches[i + 1] ? matches[i + 1].index : m.endIndex + 100
    );
    const club = cleanClub(rawClub);
    const rankCat = `${m.catRank}.(${m.catCode})`;
    const rankSex = `${m.sexRankNum}.(${m.sexCode})`;
    const podium = m.rank <= 3 ? 'SCR' : m.catRank === '1' ? 'CATEG' : null;

    results.push({
      race_slug: slug,
      event_name: eventName,
      rank_overall: m.rank,
      bib: m.bib,
      name: m.name,
      rank_sex: rankSex,
      rank_cat: rankCat,
      time: m.time,
      speed: m.speed ? `${m.speed} km/h` : null,
      club,
      podium,
      race_date: raceDate,
    });
  }

  return results;
}

async function main() {
  const slug = 'la-nocturne-de-saint-didier-saint-didier';
  const raceDate = '2026-12-05';
  console.log(`Starting import for ${slug} (${raceDate})...`);

  const solo = await parseRace('résultats/nocturne_st_didier_2026_8km.pdf', slug, '8 km', raceDate);
  console.log(
    `✓ 8 km: ${solo.length} classés (dernier rang: ${solo[solo.length - 1]?.rank_overall ?? 0}) | 1er: ${solo[0]?.name} (${solo[0]?.time}) [${solo[0]?.club}]`
  );

  const duo = await parseRace('résultats/nocturne_st_didier_2026_duo_8km.pdf', slug, 'Duo 8 km', raceDate);
  console.log(
    `✓ Duo 8 km: ${duo.length} classés (dernier rang: ${duo[duo.length - 1]?.rank_overall ?? 0}) | 1er: ${duo[0]?.name} (${duo[0]?.time})`
  );

  const allResults = [...solo, ...duo];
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
    for (const res of data) {
      stmt.run(
        res.race_slug,
        res.event_name,
        res.rank_overall,
        res.bib,
        res.name,
        res.rank_sex,
        res.rank_cat,
        res.time,
        res.speed,
        res.club,
        res.podium,
        res.race_date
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
