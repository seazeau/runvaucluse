import { PdfReader } from 'pdfreader';
import fs from 'fs';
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
    .replace(/Classement[\s\S]*$/gi, '')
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

function formatRankSex(rawSx: string): string {
  const m = rawSx.match(/^(\d+)([MFX])$/i);
  if (m) {
    return `${m[1]}.(${m[2].toUpperCase()})`;
  }
  return rawSx;
}

function determinePodium(rankOverall: number, rankCat: string): string | null {
  if (rankOverall <= 3) return 'SCR';
  if (/^1[A-Za-z]/.test(rankCat)) return 'CATEG';
  return null;
}

async function parseIndividualRace(
  filePath: string,
  slug: string,
  eventName: string,
  raceDate: string
): Promise<ParsedResult[]> {
  const rawText = await extractTextFromPdf(filePath);
  const headerRe = /Clt\s+Nom\s*-\s*Prénom\s+Doss\.\s+Clt\s+Cat\s+Cat\s+Clt\s+Sx\s+Temps\s+Moy\.\s*/gi;
  const firstHeaderMatch = headerRe.exec(rawText);
  let text = firstHeaderMatch ? rawText.slice(firstHeaderMatch.index + firstHeaderMatch[0].length) : rawText;
  text = text.replace(headerRe, ' ');
  text = text.replace(/LA FOULEE CAUMONTOISE[\s\S]*?Moy\.\s*/gi, ' ');

  const regex =
    /(\d+)\s+([A-Za-zÀ-ÖØ-öø-ÿ\s\-'\.\/]+?)\s+n°(\d+)\s+(\d+)\s+([A-Za-z0-9]+)\s+(\d+)\s+([MFX])\s+(\d{1,2}:\d{2}:\d{2})\s+(\d+\.\d+)/g;

  let match;
  const results: ParsedResult[] = [];

  while ((match = regex.exec(text)) !== null) {
    const rank = parseInt(match[1], 10);
    const name = match[2].replace(/\s+/g, ' ').trim();
    const bib = match[3];
    const catRank = match[4];
    const catCode = match[5];
    const sexRankNum = match[6];
    const sexCode = match[7].toUpperCase();
    const time = match[8];
    const speed = match[9];

    const rankCat = `${catRank}.(${catCode})`;
    const rankSex = `${sexRankNum}.(${sexCode})`;
    const podium = rank <= 3 ? 'SCR' : catRank === '1' ? 'CATEG' : null;

    results.push({
      race_slug: slug,
      event_name: eventName,
      rank_overall: rank,
      bib,
      name,
      rank_sex: rankSex,
      rank_cat: rankCat,
      time,
      speed: speed ? `${speed} km/h` : null,
      club: null,
      podium,
      race_date: raceDate,
    });
  }

  return results;
}

async function main() {
  const slug = 'la-foulee-caumontoise-caumont-sur-durance';
  const raceDate = '2026-11-29';
  console.log(`Starting import for ${slug} (${raceDate})...`);

  const jobs = [
    { file: 'résultats/caumontoise_2026_6km.pdf', event: '6 km' },
    { file: 'résultats/caumontoise_2026_10km.pdf', event: '10 km' },
    { file: 'résultats/caumontoise_2026_15km.pdf', event: '15 km' },
  ];

  const allResults: ParsedResult[] = [];

  for (const job of jobs) {
    if (!fs.existsSync(job.file)) {
      console.error(`File missing: ${job.file}`);
      continue;
    }
    const results = await parseIndividualRace(job.file, slug, job.event, raceDate);
    const maxRank = results.length > 0 ? results[results.length - 1].rank_overall : 0;
    console.log(
      `✓ ${job.event}: ${results.length} classés (dernier rang: ${maxRank}) | 1er: ${results[0]?.name} (${results[0]?.time})`
    );
    allResults.push(...results);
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
