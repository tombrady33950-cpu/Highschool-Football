import { FIRST_NAMES, LAST_NAMES } from './names';
import { DEFENSE_PLAYBOOKS, OFFENSE_PLAYBOOKS } from './data';
import { HeadCoach, Player, PlayerStats, Position, Team } from './types';

let uidCounter = 1;
export function nextId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function randomName(used?: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const f = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] || 'John';
    const l = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)] || 'Smith';
    const full = `${f} ${l}`;
    if (!used || !used.has(full)) {
      used?.add(full);
      return full;
    }
  }
  const fallback = `${FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)]} ${LAST_NAMES[randInt(0, LAST_NAMES.length - 1)]}`;
  used?.add(fallback);
  return fallback;
}

export function emptyStats(): PlayerStats {
  return {
    gamesStarted: 0,
    gamesPlayed: 0,
    wins: 0,
    passAtt: 0,
    passComp: 0,
    passYards: 0,
    passTD: 0,
    passInt: 0,
    sacked: 0,
    rushAtt: 0,
    rushYards: 0,
    rushTD: 0,
    fumbles: 0,
    receptions: 0,
    targets: 0,
    recYards: 0,
    recTD: 0,
    drops: 0,
    tackles: 0,
    sacks: 0,
    interceptions: 0,
    defended: 0,
    fumblesRec: 0,
    fgAtt: 0,
    fgMade: 0,
    xpAtt: 0,
    xpMade: 0,
    kickRets: 0,
    kickRetYards: 0,
    kickRetTDs: 0,
    puntRets: 0,
    puntRetYards: 0,
    puntRetTDs: 0,
  };
}

const LETTER_GRADES = ['F-', 'F', 'F+', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

export function getLetterGrade(num: number): string {
  const ind = clamp(Math.floor((num - 50) / 3.33), 0, 14);
  return LETTER_GRADES[ind];
}

export function getYearStr(year: number): string {
  if (year === 0) return 'RS';
  if (year === 1) return 'Fr';
  if (year === 2) return 'So';
  if (year === 3) return 'Jr';
  return 'Sr';
}

export function getFullYearStr(year: number): string {
  if (year === 0) return 'Redshirt';
  if (year === 1) return 'Freshman';
  if (year === 2) return 'Sophomore';
  if (year === 3) return 'Junior';
  return 'Senior';
}

export function getHeightStr(inches: number): string {
  const ft = Math.floor(inches / 12);
  const ins = inches % 12;
  return `${ft}' ${ins}"`;
}

export function getPersonalityLabel(personality: number): string {
  if (personality > 91) return 'Leader';
  if (personality > 84) return 'Motivated';
  if (personality > 75) return 'Steady';
  if (personality > 67) return 'Average';
  if (personality > 59) return 'Team Player';
  if (personality > 54) return 'Trouble';
  return 'Undisciplined';
}

export const POSITION_LIST: Position[] = ['QB', 'RB', 'WR', 'TE', 'OL', 'K', 'DL', 'LB', 'CB', 'S'];

export const POSITION_MIN_COUNTS: Record<Position, number> = {
  QB: 3,
  RB: 5,
  WR: 8,
  TE: 3,
  OL: 11,
  K: 2,
  DL: 10,
  LB: 7,
  CB: 7,
  S: 5,
};

export const POSITION_STARTERS: Record<Position, number> = {
  QB: 1,
  RB: 2,
  WR: 3,
  TE: 1,
  OL: 5,
  K: 1,
  DL: 4,
  LB: 3,
  CB: 3,
  S: 2,
};

export const POSITION_ATTR_LABELS: Record<Position, [string, string, string, string]> = {
  QB: ['Throw Power', 'Accuracy', 'Evasion', 'Speed'],
  RB: ['Rush Power', 'Speed', 'Evasion', 'Catching'],
  WR: ['Catching', 'Speed', 'Evasion', 'Jumping'],
  TE: ['Catching', 'Speed', 'Run Block', 'Awareness'],
  OL: ['Strength', 'Run Block', 'Pass Block', 'Awareness'],
  K: ['Kick Power', 'Accuracy', 'Clumsiness', 'Pressure'],
  DL: ['Strength', 'Run Stop', 'Pass Rush', 'Tackling'],
  LB: ['Coverage', 'Run Stop', 'Tackling', 'Speed'],
  CB: ['Coverage', 'Speed', 'Tackling', 'Jumping'],
  S: ['Coverage', 'Speed', 'Tackling', 'Run Stop'],
};

const HEIGHT_WEIGHT_SPEC: Record<Position, { hAvg: number; hMin: number; hMax: number; wAvg: number; wMin: number; wMax: number; importance: number }> = {
  QB: { hAvg: 75, hMin: -4, hMax: 3, wAvg: 223, wMin: -35, wMax: 30, importance: 1 },
  RB: { hAvg: 71, hMin: -4, hMax: 4, wAvg: 215, wMin: -20, wMax: 30, importance: 1.5 },
  WR: { hAvg: 73, hMin: -4, hMax: 4, wAvg: 201, wMin: -25, wMax: 30, importance: 2 },
  TE: { hAvg: 76, hMin: -3, hMax: 4, wAvg: 252, wMin: -20, wMax: 25, importance: 4 },
  OL: { hAvg: 76, hMin: -3, hMax: 4, wAvg: 308, wMin: -25, wMax: 35, importance: 2.5 },
  K: { hAvg: 72, hMin: -3, hMax: 4, wAvg: 192, wMin: -20, wMax: 25, importance: 5 },
  DL: { hAvg: 75, hMin: -3, hMax: 4, wAvg: 290, wMin: -30, wMax: 40, importance: 2.5 },
  LB: { hAvg: 74, hMin: -3, hMax: 3, wAvg: 242, wMin: -20, wMax: 25, importance: 2.5 },
  CB: { hAvg: 71, hMin: -3, hMax: 3, wAvg: 195, wMin: -18, wMax: 20, importance: 2.5 },
  S: { hAvg: 72, hMin: -3, hMax: 3, wAvg: 206, wMin: -18, wMax: 22, importance: 1.5 },
};

export function computePlayerOverall(pos: Position, a1: number, a2: number, a3: number, a4: number): number {
  let ovr = 60;
  switch (pos) {
    case 'QB':
      ovr = (a1 * 3 + a2 * 4 + a3 * 2 + a4) / 10;
      break;
    case 'RB':
      ovr = (a1 * 3 + a2 * 3 + a3 * 3 + a4) / 10;
      break;
    case 'WR':
      ovr = (a1 * 3 + a2 * 3 + a3 * 2 + a4 * 2) / 10;
      break;
    case 'TE':
      ovr = (a1 * 3 + a2 * 2 + a3 * 3 + a4 * 2) / 10;
      break;
    case 'OL':
      ovr = (a1 * 3 + a2 * 3 + a3 * 3 + a4) / 10;
      break;
    case 'K':
      ovr = (a1 * 4 + a2 * 4 + a4 * 2) / 10;
      break;
    case 'DL':
      ovr = (a1 * 3 + a2 * 3 + a3 * 3 + a4) / 10;
      break;
    case 'LB':
      ovr = (a1 * 3 + a2 * 3 + a3 * 2 + a4 * 2) / 10;
      break;
    case 'CB':
      ovr = (a1 * 4 + a2 * 3 + a3 + a4 * 2) / 10;
      break;
    case 'S':
      ovr = (a1 * 3 + a2 * 2 + a3 * 2 + a4 * 3) / 10;
      break;
  }
  return clamp(Math.round(ovr), 35, 99);
}

export function computeScoutStars(ratOvr: number, ratPot: number, year: number): number {
  const five = 84;
  const four = 78;
  const three = 68;
  const two = 58;
  const score = year < 2 ? (4 * ratOvr + ratPot) / 5 : ratOvr - (year * (100 - ratPot)) / 7;
  if (score >= five) return 5;
  if (score >= four) return 4;
  if (score >= three) return 3;
  if (score >= two) return 2;
  return 1;
}

export function createPlayer(
  pos: Position,
  year: number,
  stars: number,
  teamPrestige: number,
  teamLocation: number,
  usedNames?: Set<string>,
  opts?: { isWalkOn?: boolean; isTransfer?: boolean; isGradTransfer?: boolean; customName?: string; customOvr?: number }
): Player {
  const spec = HEIGHT_WEIGHT_SPEC[pos];
  const ratBase = 60;
  const yearFactor = 5;
  const starFactor = 2.5;
  const ratTolerance = 20;

  const ratPot = opts?.isWalkOn ? randInt(35, 72) : randInt(50, 99);
  const ratFootIQ = randInt(50, 99);
  const ratDur = randInt(50, 99);
  const personality = randInt(50, 99);
  const homeState = randInt(0, 49);

  const baseBoost = opts?.isWalkOn
    ? 44 + year * 3
    : opts?.customOvr
      ? opts.customOvr
      : ratBase + year * yearFactor + stars * starFactor;

  const genAttr = (offset = 0) => {
    if (opts?.customOvr) return clamp(Math.round(opts.customOvr + randInt(-6, 6) + offset), 38, 97);
    if (opts?.isWalkOn) return clamp(Math.round(baseBoost - randInt(0, 14) + offset), 35, 72);
    return clamp(Math.round(baseBoost - Math.random() * ratTolerance + offset), 38, 97);
  };

  const attr1 = genAttr(0);
  const attr2 = genAttr(0);
  const attr3 = genAttr(pos === 'K' ? -10 : 0);
  const attr4 = genAttr(pos === 'QB' || pos === 'RB' ? -8 : 0);
  const ratOvr = computePlayerOverall(pos, attr1, attr2, attr3, attr4);

  const recruitRating = opts?.isWalkOn ? 0 : computeScoutStars(ratOvr, ratPot, year);
  const costBaseRating = 35;
  const recruitTolerance = (60 - teamPrestige) / spec.importance;
  let cost = Math.round(Math.pow(Math.max(10, ratOvr - costBaseRating), 2) / 5 + Math.random() * Math.max(5, recruitTolerance));
  cost = Math.round(cost / spec.importance);
  const locFactor = Math.abs(teamLocation - Math.floor(homeState / 10)) - 2.5;
  cost += Math.round(Math.random() * locFactor * 15);
  if (cost < 15) cost = randInt(15, 45);
  if (opts?.isWalkOn) cost = 0;

  const wasRedshirt = year > 1 && Math.random() < 0.35;

  return {
    id: nextId('pl'),
    name: opts?.customName || randomName(usedNames),
    position: pos,
    year,
    ratOvr,
    ratOvrStart: ratOvr,
    ratPot,
    ratFootIQ,
    ratDur,
    ratImprovement: 0,
    homeState,
    personality,
    height: spec.hAvg + randInt(spec.hMin, spec.hMax),
    weight: spec.wAvg + randInt(spec.wMin, spec.wMax),
    recruitRating,
    cost,
    isRedshirt: false,
    wasRedshirt,
    isMedicalRS: false,
    isTransfer: Boolean(opts?.isTransfer),
    isGradTransfer: Boolean(opts?.isGradTransfer),
    isWalkOn: Boolean(opts?.isWalkOn),
    isInjured: false,
    injury: null,
    isSuspended: false,
    weeksSuspended: 0,
    troubledTimes: 0,
    attr1,
    attr2,
    attr3,
    attr4,
    wonHeisman: false,
    wonAllAmerican: false,
    wonAllConference: false,
    wonTopFreshman: false,
    wonAllFreshman: false,
    careerHeismans: 0,
    careerAllAmerican: 0,
    careerAllConference: 0,
    careerTopFreshman: 0,
    careerAllFreshman: 0,
    seasonStats: emptyStats(),
    careerStats: emptyStats(),
  };
}

export function generateInitialRoster(teamPrestige: number, teamLocation: number, usedNames?: Set<string>): Player[] {
  const roster: Player[] = [];
  const stars = Math.max(1, Math.round(teamPrestige / 16));
  const counts = POSITION_MIN_COUNTS;
  for (const pos of POSITION_LIST) {
    const n = counts[pos];
    for (let i = 0; i < n; i++) {
      const year = (i % 4) + 1;
      roster.push(createPlayer(pos, year, stars, teamPrestige, teamLocation, usedNames));
    }
  }
  sortRosterByPosAndOvr(roster);
  return roster;
}

export function sortRosterByPosAndOvr(roster: Player[]): void {
  const posRank = new Map<Position, number>(POSITION_LIST.map((p, i) => [p, i]));
  roster.sort((a, b) => {
    const pa = posRank.get(a.position) ?? 99;
    const pb = posRank.get(b.position) ?? 99;
    if (pa !== pb) return pa - pb;
    // Active non-redshirted players first by overall
    const aAvail = !a.isRedshirt && !a.isTransfer && !a.isMedicalRS ? 1 : 0;
    const bAvail = !b.isRedshirt && !b.isTransfer && !b.isMedicalRS ? 1 : 0;
    if (aAvail !== bAvail) return bAvail - aAvail;
    return b.ratOvr - a.ratOvr;
  });
}

export function getPlayersAtPos(team: Team, pos: Position, activeOnly = false): Player[] {
  const list = team.roster.filter((p) => p.position === pos);
  if (!activeOnly) return list;
  const active = list.filter((p) => !p.isRedshirt && !p.isMedicalRS && !p.isTransfer && !p.isInjured && !p.isSuspended);
  return active.length > 0 ? active : list;
}

export function getPlayerAtPos(team: Team, pos: Position, depthIndex: number): Player {
  const active = getPlayersAtPos(team, pos, true);
  if (active.length > 0) {
    return active[Math.min(depthIndex, active.length - 1)];
  }
  const all = getPlayersAtPos(team, pos, false);
  if (all.length > 0) return all[Math.min(depthIndex, all.length - 1)];
  // Emergency fallback dummy
  return team.roster[0];
}

export function createHeadCoach(
  teamAbbr: string | null,
  stars: number,
  baselinePrestige: number,
  usedNames?: Set<string>,
  newhire = false,
  customName?: string
): HeadCoach {
  const ratOff = clamp(Math.round(45 + stars * 5 - Math.random() * (newhire ? 20 : 15)), 35, 92);
  const ratDef = clamp(Math.round(45 + stars * 5 - Math.random() * (newhire ? 20 : 15)), 35, 92);
  const ratTalent = clamp(Math.round(45 + Math.random() * 50), 35, 95);
  const ratDiscipline = clamp(Math.round(45 + Math.random() * 45), 35, 90);
  const ratPot = clamp(Math.round(50 + Math.random() * 45), 40, 99);
  const ratOvr = Math.round((ratOff + ratDef + ratTalent + ratDiscipline) / 4);

  return {
    id: nextId('hc'),
    name: customName || randomName(usedNames),
    teamAbbr,
    age: newhire ? randInt(30, 44) : randInt(31, 58),
    year: 0,
    contractYear: newhire ? 0 : randInt(0, 4),
    contractLength: 6,
    ratOvr,
    ratPot,
    ratOff,
    ratDef,
    ratTalent,
    ratDiscipline,
    ratImprovement: 0,
    offStrat: randInt(0, OFFENSE_PLAYBOOKS.length - 1),
    defStrat: randInt(0, DEFENSE_PLAYBOOKS.length - 1),
    baselinePrestige,
    cumulativePrestige: 0,
    teamWins: 0,
    teamLosses: 0,
    wins: 0,
    losses: 0,
    bowlwins: 0,
    bowllosses: 0,
    confchamp: 0,
    natchamp: 0,
    allamericans: 0,
    allconference: 0,
    confAward: 0,
    awards: 0,
    wonConfHC: false,
    wonTopHC: false,
    retired: false,
    history: [],
  };
}

export function getHCOverall(hc: HeadCoach): number {
  return Math.round((hc.ratOff + hc.ratDef + hc.ratTalent + hc.ratDiscipline) / 4);
}

export function getCoachStatusLabel(hc: HeadCoach, currentPrestige: number): string {
  if (hc.baselinePrestige > currentPrestige + 5) return 'Hot Seat';
  if (hc.baselinePrestige + 7 < currentPrestige) return 'Secure';
  if (hc.baselinePrestige + 3 < currentPrestige) return 'Safe';
  if (hc.baselinePrestige > currentPrestige + 3) return 'Unsafe';
  return 'OK';
}

export function getCoachScore(hc: HeadCoach, team: Team): number {
  const prestigeDiff = team.teamPrestige - team.teamPrestigeStart;
  return prestigeDiff * 10 + Math.round(team.teamStrengthOfWins / 20) + 3 * hc.teamWins - hc.teamLosses + 60;
}

export function getCoachCareerScore(hc: HeadCoach): number {
  if (hc.year < 1) return 0;
  return Math.round(
    (5 * (hc.wins + hc.teamWins) -
      2 * (hc.losses + hc.teamLosses) +
      10 * hc.natchamp +
      3 * hc.confchamp +
      10 * hc.awards +
      3 * hc.confAward +
      hc.allconference +
      2 * hc.allamericans +
      5 * hc.cumulativePrestige) /
      hc.year
  );
}

export function getCoachSeasonGrade(score: number): string {
  if (score > 140) return 'A';
  if (score > 100) return 'B';
  if (score > 60) return 'C';
  if (score > 40) return 'D';
  return 'F';
}

export function getHeismanScore(p: Player, confPrestige: number): number {
  const adjGames = Math.min(11, p.seasonStats.gamesStarted);
  const statBonus =
    p.position === 'QB'
      ? p.seasonStats.passYards * 0.12 + p.seasonStats.passTD * 28 - p.seasonStats.passInt * 20 + p.seasonStats.rushYards * 0.15 + p.seasonStats.rushTD * 25
      : p.position === 'RB'
        ? p.seasonStats.rushYards * 0.25 + p.seasonStats.rushTD * 32 + p.seasonStats.recYards * 0.15 + p.seasonStats.recTD * 25
        : p.position === 'WR' || p.position === 'TE'
          ? p.seasonStats.recYards * 0.28 + p.seasonStats.recTD * 34
          : p.seasonStats.tackles * 6 + p.seasonStats.sacks * 28 + p.seasonStats.interceptions * 45 + p.seasonStats.defended * 10;

  return Math.round(p.ratOvr * adjGames + confPrestige * 5 + statBonus);
}

export function getPotentialOverall(p: Player, hcTalent: number): number {
  return clamp(Math.round(p.ratOvr + ((3 * p.ratPot + 2 * hcTalent) / 50) * Math.max(0, 4 - p.year)), p.ratOvr, 99);
}

export function getPlayerStatSummary(p: Player): string {
  const s = p.seasonStats;
  switch (p.position) {
    case 'QB':
      return `${s.passComp}/${s.passAtt}, ${s.passYards} yds, ${s.passTD} TD, ${s.passInt} INT` + (s.rushYards > 50 ? ` | ${s.rushYards} rush yds, ${s.rushTD} TD` : '');
    case 'RB':
      return `${s.rushAtt} att, ${s.rushYards} yds, ${s.rushTD} TD` + (s.receptions > 0 ? ` | ${s.receptions} rec, ${s.recYards} yds` : '');
    case 'WR':
    case 'TE':
      return `${s.receptions} rec, ${s.recYards} yds, ${s.recTD} TD`;
    case 'K':
      return `${s.fgMade}/${s.fgAtt} FG, ${s.xpMade}/${s.xpAtt} XP`;
    case 'DL':
    case 'LB':
    case 'CB':
    case 'S':
      return `${s.tackles} tkl, ${s.sacks} sck, ${s.interceptions} int, ${s.defended} pdef`;
    default:
      return `${s.gamesStarted} GS (${s.gamesPlayed} GP)`;
  }
}
