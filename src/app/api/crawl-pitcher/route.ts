import { axiosInstance } from '@/lib/axios';
import { formatInning, parseInning } from '@/lib/inning';
import {
  LEAGUE_PARAMS,
  OVERALL_LEAGUE,
  type LeagueParams,
  type League,
} from '@/lib/leagues';
import { supabase } from '@/lib/supabase';
import * as cheerio from 'cheerio';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { rejectUnauthorizedCrawl } from '@/lib/crawl-auth';

const BASE_URL =
  'http://www.gameone.kr/club/info/ranking/pitcher?club_idx=35417';

const NUMERIC_FIELDS = [
  'games',
  'wins',
  'losses',
  'saves',
  'holds',
  'batters',
  'atbats',
  'pitches',
  'hits',
  'homeruns',
  'sacrificehits',
  'sacrificeflies',
  'walks',
  'intentionalwalks',
  'hitbypitch',
  'strikeouts',
  'wildpitches',
  'balks',
  'runs',
  'earnedruns',
];

type CrawlTask =
  | {
      kind: 'league';
      season: string;
      league: League;
      paramsList: LeagueParams[];
    }
  | {
      kind: 'overall';
      season: string;
    };

function buildTasks(): CrawlTask[] {
  const tasks: CrawlTask[] = [];
  for (const [season, leagueMap] of Object.entries(LEAGUE_PARAMS)) {
    if (!leagueMap) continue;
    for (const [league, paramsArr] of Object.entries(leagueMap)) {
      if (paramsArr.length === 0) continue;
      tasks.push({
        kind: 'league',
        season,
        league: league as League,
        paramsList: paramsArr,
      });
    }
    tasks.push({ kind: 'overall', season });
  }
  return tasks;
}

function parseNumber(val: string, useNull = false) {
  if (val === '-' || val === '') return useNull ? null : 0;
  return isNaN(Number(val)) ? (useNull ? null : 0) : Number(val);
}

function parseRows(html: string, season: string, league: string) {
  const $ = cheerio.load(html);
  const rows = $('#require .ranking_table tbody tr');
  const pitchers: any[] = [];
  rows.each((_, row) => {
    const cols = $(row)
      .find('th, td')
      .map((_, cell) => $(cell).text().trim())
      .get();
    if (cols.length === 0) return;

    const nameWithNumber = cols[1];
    const nameMatch = nameWithNumber.match(/^(.+?)\((\d+)\)$/);
    const playerName = nameMatch ? nameMatch[1].trim() : nameWithNumber;
    const backNumber = nameMatch ? nameMatch[2] : null;

    pitchers.push({
      season,
      league,
      name: playerName,
      back_number: backNumber,
      era: parseNumber(cols[2], true),
      games: parseNumber(cols[3]),
      wins: parseNumber(cols[4]),
      losses: parseNumber(cols[5]),
      saves: parseNumber(cols[6]),
      holds: parseNumber(cols[7]),
      winrate: parseNumber(cols[8], true),
      batters: parseNumber(cols[9]),
      atbats: parseNumber(cols[10]),
      pitches: parseNumber(cols[11]),
      innings: cols[12],
      hits: parseNumber(cols[13]),
      homeruns: parseNumber(cols[14]),
      sacrificehits: parseNumber(cols[15]),
      sacrificeflies: parseNumber(cols[16]),
      walks: parseNumber(cols[17]),
      intentionalwalks: parseNumber(cols[18]),
      hitbypitch: parseNumber(cols[19]),
      strikeouts: parseNumber(cols[20]),
      wildpitches: parseNumber(cols[21]),
      balks: parseNumber(cols[22]),
      runs: parseNumber(cols[23]),
      earnedruns: parseNumber(cols[24]),
      whip: parseNumber(cols[25], true),
      opponent_avg: parseNumber(cols[26], true),
      strikeout_rate: parseNumber(cols[27], true),
    });
  });
  return pitchers;
}

async function fetchLeagueRows(
  season: string,
  league: League,
  params: LeagueParams,
) {
  const url =
    BASE_URL +
    `&kind=5&season=${encodeURIComponent(season)}` +
    `&lig_idx=${String(params.lig_idx)}&group=${String(params.group)}&part=${String(params.part)}`;
  const { data: html } = await axiosInstance.get(url);
  return parseRows(html, season, league);
}

async function fetchOverallRows(season: string) {
  const url = BASE_URL + `&season=${encodeURIComponent(season)}`;
  const { data: html } = await axiosInstance.get(url);
  return parseRows(html, season, OVERALL_LEAGUE);
}

function mergeByName(rows: any[]): any[] {
  const grouped = Map.groupBy(rows, (row) => String(row.name));
  return Array.from(grouped.values()).map((records) => {
    if (records.length === 1) return records[0];
    const base = records[0];
    const total: Record<string, number> = {};
    for (const f of NUMERIC_FIELDS) {
      total[f] = records.reduce<number>(
        (acc, cur) => acc + (Number(cur[f]) || 0),
        0,
      );
    }
    const totalInnings = records.reduce<number>(
      (acc, cur) => acc + parseInning(cur.innings),
      0,
    );
    const era = totalInnings
      ? Number(((total.earnedruns * 9) / totalInnings).toFixed(2))
      : null;
    const whip = totalInnings
      ? Number(((total.hits + total.walks) / totalInnings).toFixed(2))
      : null;
    const winrate =
      total.wins + total.losses > 0
        ? Number((total.wins / (total.wins + total.losses)).toFixed(3))
        : null;
    const opponent_avg = total.atbats
      ? Number((total.hits / total.atbats).toFixed(3))
      : null;
    const strikeout_rate = total.batters
      ? Number(((total.strikeouts / total.batters) * 100).toFixed(1))
      : null;

    return {
      season: base.season,
      league: base.league,
      name: base.name,
      back_number: base.back_number,
      ...total,
      innings: formatInning(totalInnings),
      era,
      whip,
      winrate,
      opponent_avg,
      strikeout_rate,
    };
  });
}

export async function GET(req: Request) {
  const unauthorized = rejectUnauthorizedCrawl(req);
  if (unauthorized) return unauthorized;

  try {
    const tasks = buildTasks();
    const results = await Promise.all(
      tasks.map(async (task) => {
        let pitchers: any[] = [];
        let label: string;

        if (task.kind === 'league') {
          const all: any[] = [];
          for (const params of task.paramsList) {
            all.push(...(await fetchLeagueRows(task.season, task.league, params)));
          }
          pitchers = task.paramsList.length > 1 ? mergeByName(all) : all;
          label = task.league;
        } else {
          pitchers = await fetchOverallRows(task.season);
          label = OVERALL_LEAGUE;
        }

        if (pitchers.length > 0) {
          const { error } = await supabase
            .from('pitcher_stats')
            .upsert(pitchers, { onConflict: 'season,name,league' });
          if (error) {
            throw new Error(
              `Supabase upsert error (${task.season} ${label}): ${error.message}`,
            );
          }
        }
        return { season: task.season, league: label, count: pitchers.length };
      }),
    );
    // 갱신된 기록이 5분 캐시를 기다리지 않고 바로 노출되도록 무효화
    revalidateTag('stats', { expire: 0 });
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json(
      { error: '투수 크롤링 또는 저장 실패', detail: String(e) },
      { status: 500 },
    );
  }
}
