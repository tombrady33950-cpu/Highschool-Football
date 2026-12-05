import {
  ConferenceSeed,
  DEFAULT_BOWLS,
  DEFAULT_CONFERENCES,
  DEFAULT_TEAMS,
  PRO_TEAMS,
  TeamSeed,
} from './data';
import { simulateGame, updateTeamTalentRatings } from './gameSim';
import {
  advanceCoachingStaffSeason,
  createAssistantCoach,
  createCoachingStaffFreeAgents,
  createInitialCoachingStaff,
  getBestPromotionCandidate,
  getPositionCoachRating,
  makeCoachingTreeEntry,
} from './coachingStaff';
import {
  clamp,
  computePlayerOverall,
  createHeadCoach,
  createPlayer,
  emptyStats,
  getCoachCareerScore,
  getCoachScore,
  getHCOverall,
  getHeismanScore,
  getPlayerStatSummary,
  getYearStr,
  nextId,
  POSITION_LIST,
  POSITION_MIN_COUNTS,
  randInt,
  sortRosterByPosAndOvr,
} from './players';
import {
  CoachingOffer,
  Conference,
  Game,
  GameMode,
  HeadCoach,
  League,
  Player,
  Position,
  PrestigeMode,
  RecordEntry,
  Recruit,
  SeasonAwards,
  Team,
} from './types';

function makeEmptyRecords(): Record<string, RecordEntry | null> {
  return {
    'Team PPG': null,
    'Team Opp PPG': null,
    'Team YPG': null,
    'Team Opp YPG': null,
    'Team TO Diff': null,
    'Pass Yards': null,
    'Pass TDs': null,
    'Rush Yards': null,
    'Rush TDs': null,
    'Receptions': null,
    'Rec Yards': null,
    'Rec TDs': null,
    'Tackles': null,
    'Sacks': null,
    'Interceptions': null,
    'Field Goals': null,
    'Coach Wins': null,
    'National Championships': null,
    'Conf Championships': null,
  };
}

function checkRecord(
  records: Record<string, RecordEntry | null>,
  key: string,
  val: number,
  holder: string,
  teamAbbr: string,
  year: number,
  lowerBetter = false
): void {
  const existing = records[key];
  if (!existing) {
    records[key] = { number: val, holder, teamAbbr, year };
    return;
  }
  if (lowerBetter ? val < existing.number : val > existing.number) {
    records[key] = { number: val, holder, teamAbbr, year };
  }
}

export function createLeague(options: {
  prestigeMode: PrestigeMode;
  gameMode: GameMode;
  customUniverse?: { conferences: ConferenceSeed[]; teams: TeamSeed[]; bowlNames: string[] };
}): League {
  const usedNames = new Set<string>();
  const confSeeds = options.customUniverse?.conferences || DEFAULT_CONFERENCES;
  const teamSeeds = options.customUniverse?.teams || DEFAULT_TEAMS;
  const bowlNames = options.customUniverse?.bowlNames || DEFAULT_BOWLS;

  const conferences: Conference[] = confSeeds.map((c, idx) => ({
    confName: c.confName,
    divisions: c.divisions,
    confTeams: [],
    confPrestige: 50,
    confTV: idx < 5,
    confTVContract: idx < 5 ? randInt(3, 7) : 0,
    confTVBonus: idx < 5 ? 900 : 0,
    tvName: `${c.confName} Network`,
    ccgGameId: null,
  }));

  const confMap = new Map<string, Conference>(conferences.map((c) => [c.confName, c]));
  const teams: Record<string, Team> = {};

  teamSeeds.forEach((seed, idx) => {
    let prestige = seed.prestige;
    if (options.prestigeMode === 'RANDOM') {
      const confIdx = conferences.findIndex((c) => c.confName === seed.conference);
      prestige = confIdx >= 0 && confIdx < 5 ? randInt(60, 94) : randInt(25, 65);
    } else if (options.prestigeMode === 'EQUALIZE') {
      prestige = 60;
    }

    const roster = generateInitialTeamRoster(prestige, seed.location, usedNames);
    const stars = Math.max(1, Math.round(prestige / 16));
    const coach = createHeadCoach(seed.abbr, stars, prestige, usedNames, false);

    const team: Team = {
      name: seed.name,
      abbr: seed.abbr,
      conference: seed.conference,
      division: seed.division,
      location: seed.location,
      rivalAbbr: seed.rivalAbbr,
      userControlled: idx === 0,
      showPopups: true,
      penalized: false,
      bowlBan: false,
      recentPenalty: false,
      playbookOffNum: randInt(0, 5),
      playbookDefNum: randInt(0, 4),
      teamBudget: prestige * 20,
      teamRecruitBudget: prestige * 15,
      teamDisciplineScore: randInt(70, 95),
      teamFacilities: Math.max(1, Math.round(prestige / 18)),
      teamStadium: Math.max(1, Math.round(prestige / 18)),
      wins: 0,
      losses: 0,
      confWins: 0,
      confLosses: 0,
      divWins: 0,
      divLosses: 0,
      totalWins: 0,
      totalLosses: 0,
      totalCCs: 0,
      totalNCs: 0,
      totalCCLosses: 0,
      totalNCLosses: 0,
      totalBowls: 0,
      totalBowlLosses: 0,
      winStreakCount: 0,
      winStreakStartYear: 2019,
      teamPoints: 0,
      teamOppPoints: 0,
      teamYards: 0,
      teamOppYards: 0,
      teamPassYards: 0,
      teamRushYards: 0,
      teamOppPassYards: 0,
      teamOppRushYards: 0,
      teamTODiff: 0,
      teamPrestige: prestige,
      teamPrestigeStart: prestige,
      projectedPollRank: 1,
      projectedWins: 6,
      teamChemistry: 75,
      teamOffTalent: 70,
      teamDefTalent: 70,
      teamPollScore: prestige,
      teamStrengthOfWins: 0,
      teamSOS: 0,
      disciplinePts: 0,
      rankTeamPollScore: idx + 1,
      rankTeamPrestige: idx + 1,
      rankTeamPrestigeStart: idx + 1,
      rankTeamSOS: idx + 1,
      rankTeamStrengthOfWins: idx + 1,
      rankTeamPoints: idx + 1,
      rankTeamOppPoints: idx + 1,
      rankTeamYards: idx + 1,
      rankTeamOppYards: idx + 1,
      rankTeamPassYards: idx + 1,
      rankTeamRushYards: idx + 1,
      rankTeamOppPassYards: idx + 1,
      rankTeamOppRushYards: idx + 1,
      rankTeamTODiff: idx + 1,
      rankTeamOffTalent: idx + 1,
      rankTeamDefTalent: idx + 1,
      rankTeamDisciplineScore: idx + 1,
      rankTeamBudget: idx + 1,
      rankTeamFacilities: idx + 1,
      rankTeamChemistry: idx + 1,
      confChampion: '',
      semiFinalWL: '',
      natChampWL: '',
      bowlName: '',
      bowlWL: '',
      coach,
      roster,
      scheduleIds: [],
      teamHistory: [],
      hallOfFame: [],
      teamRecords: makeEmptyRecords(),
    coachingStaff: {},
    };

    team.coachingStaff = createInitialCoachingStaff(team, usedNames);
    updateTeamTalentRatings(team);
    teams[team.abbr] = team;
    const conf = confMap.get(seed.conference);
    if (conf) conf.confTeams.push(team.abbr);
  });

  // Update conf prestiges
  for (const c of conferences) {
    if (c.confTeams.length > 0) {
      c.confPrestige = Math.round(
        c.confTeams.reduce((acc, a) => acc + teams[a].teamPrestige, 0) / c.confTeams.length
      );
    }
  }

  const league: League = {
    version: 'v1.3.16',
    year: 2019,
    currentWeek: 0,
    phase: 'PRESEASON',
    gameMode: options.gameMode,
    userTeamAbbr: teamSeeds[0].abbr,
    conferences,
    teams,
    teamOrder: Object.keys(teams),
    games: {},
    bowlNames,
    newsStories: {
      0: [
        'New Season Begins!>Welcome to the 2019 College Football season! Set your depth chart, offensive/defensive playbooks, and review your schedule before kicking off Week 1.',
      ],
    },
    weeklyScores: {},
    pollHistory: [],
    leagueHistory: [],
    leagueHoF: [],
    leagueRecords: makeEmptyRecords(),
    coachDatabase: Object.values(teams).map((t) => t.coach),
    coachFreeAgents: [],
    coachingStaffFreeAgents: createCoachingStaffFreeAgents(36, usedNames),
    coachingStaffOffers: [],
    coachingTree: [],
    coachingStaffNews: [],
    longestWinStreak: { teamAbbr: teamSeeds[0].abbr, count: 0, year: 2019 },
    seasonAwards: null,
    upcomingFreshmanClass: generateFreshmanClass(65, 2, usedNames),
    recruitingPool: [],
    recruitingBudget: 0,
    recruitedPlayers: [],
    graduatingSummary: [],
    transferSummary: [],
    coachingOffers: [],
    wasFired: false,
    showPopups: true,
    showInjuryReport: true,
    fullGameLog: false,
    showPotential: false,
    confRealignment: true,
    enableProRel: false,
    enableUnivProRel: false,
    enableTV: true,
    neverRetire: false,
    expPlayoffs: false,
  };

  setupSeasonSchedule(league);
  setTeamRanks(league);
  setPreseasonProjections(league);
  return league;
}

function generateInitialTeamRoster(prestige: number, location: number, usedNames: Set<string>): Player[] {
  const roster: Player[] = [];
  const stars = Math.max(1, Math.round(prestige / 16));
  for (const pos of POSITION_LIST) {
    const n = POSITION_MIN_COUNTS[pos];
    for (let i = 0; i < n; i++) {
      const yr = (i % 4) + 1;
      roster.push(createPlayer(pos, yr, stars, prestige, location, usedNames));
    }
  }
  sortRosterByPosAndOvr(roster);
  return roster;
}

export function selectUserTeam(league: League, abbr: string, coachName: string): void {
  for (const t of Object.values(league.teams)) {
    t.userControlled = false;
  }
  const chosen = league.teams[abbr];
  if (!chosen) return;
  chosen.userControlled = true;
  league.userTeamAbbr = chosen.abbr;
  // Create fresh user coach
  const previousCoachName = chosen.coach.name;
  const stars = Math.max(1, Math.round(chosen.teamPrestige / 16));
  const newCoach = createHeadCoach(chosen.abbr, stars, chosen.teamPrestige, undefined, true, coachName);
  chosen.coach = newCoach;
  Object.values(chosen.coachingStaff || {}).forEach((assistant) => {
    if (!assistant) return;
    assistant.mentorCoachName = newCoach.name;
    if (assistant.coachingTreeRoot === previousCoachName) assistant.coachingTreeRoot = newCoach.name;
  });
  if (!league.coachDatabase.some((c) => c.id === newCoach.id)) {
    league.coachDatabase.push(newCoach);
  }
}

export function setupSeasonSchedule(league: League): void {
  league.games = {};
  for (const t of Object.values(league.teams)) {
    t.scheduleIds = [];
    t.wins = 0;
    t.losses = 0;
    t.confWins = 0;
    t.confLosses = 0;
    t.divWins = 0;
    t.divLosses = 0;
    t.teamPoints = 0;
    t.teamOppPoints = 0;
    t.teamYards = 0;
    t.teamOppYards = 0;
    t.teamPassYards = 0;
    t.teamRushYards = 0;
    t.teamOppPassYards = 0;
    t.teamOppRushYards = 0;
    t.teamTODiff = 0;
    t.confChampion = '';
    t.semiFinalWL = '';
    t.natChampWL = '';
    t.bowlName = '';
    t.bowlWL = '';
    t.teamPrestigeStart = t.teamPrestige;
    t.disciplinePts = 0;
    t.coach.teamWins = 0;
    t.coach.teamLosses = 0;
    t.coach.wonConfHC = false;
    t.coach.wonTopHC = false;
    for (const p of t.roster) {
      p.seasonStats = emptyStats();
      p.wonHeisman = false;
      p.wonAllAmerican = false;
      p.wonAllConference = false;
      p.wonTopFreshman = false;
      p.wonAllFreshman = false;
    }
  }

  // Track matchups per week (1..12) so every team plays 12 games cleanly without conflicts
  const busy = new Map<number, Set<string>>();
  for (let w = 1; w <= 12; w++) busy.set(w, new Set());

  const addGame = (week: number, homeAbbr: string, awayAbbr: string, gameName: string): boolean => {
    const b = busy.get(week)!;
    if (b.has(homeAbbr) || b.has(awayAbbr) || homeAbbr === awayAbbr) return false;
    const id = nextId('gm');
    const gm: Game = {
      id,
      homeAbbr,
      awayAbbr,
      gameName,
      week,
      hasPlayed: false,
      homeScore: 0,
      awayScore: 0,
      homeQScore: [0, 0, 0, 0, 0],
      awayQScore: [0, 0, 0, 0, 0],
      numOT: 0,
      homeYards: 0,
      awayYards: 0,
      homePassYards: 0,
      awayPassYards: 0,
      homeRushYards: 0,
      awayRushYards: 0,
      homeTOs: 0,
      awayTOs: 0,
      homePollRankAtGame: league.teams[homeAbbr].rankTeamPollScore,
      awayPollRankAtGame: league.teams[awayAbbr].rankTeamPollScore,
      gameEventLog: '',
      homeBox: [],
      awayBox: [],
    };
    league.games[id] = gm;
    league.teams[homeAbbr].scheduleIds.push(id);
    league.teams[awayAbbr].scheduleIds.push(id);
    b.add(homeAbbr);
    b.add(awayAbbr);
    return true;
  };

  // 1. Schedule Week 12 Rivalry Games first where possible
  const allTeams = Object.values(league.teams);
  for (const t of allTeams) {
    if (t.rivalAbbr && league.teams[t.rivalAbbr] && !busy.get(12)!.has(t.abbr) && !busy.get(12)!.has(t.rivalAbbr)) {
      const rival = league.teams[t.rivalAbbr];
      const isConf = t.conference === rival.conference && t.conference !== 'Independent';
      const label = isConf ? 'Conference' : 'OOC';
      const homeFirst = league.year % 2 === 0;
      addGame(12, homeFirst ? t.abbr : rival.abbr, homeFirst ? rival.abbr : t.abbr, `${label} (Rivalry)`);
    }
  }

  // 2. Schedule Conference Games across weeks 4..12
  for (const conf of league.conferences) {
    if (conf.confName === 'Independent' || conf.confTeams.length < 4) continue;
    const members = [...conf.confTeams];
    // Shuffle slightly each season
    members.sort(() => Math.random() - 0.5);
    const targetConfGames = Math.min(9, members.length - 1);
    const pairUsed = new Set<string>();

    // Mark already scheduled week 12 conf rivalries
    for (const gm of Object.values(league.games)) {
      if (members.includes(gm.homeAbbr) && members.includes(gm.awayAbbr)) {
        const key = [gm.homeAbbr, gm.awayAbbr].sort().join('_');
        pairUsed.add(key);
      }
    }

    for (let w = 4; w <= 12; w++) {
      const wb = busy.get(w)!;
      const avail = members.filter((a) => !wb.has(a));
      for (let i = 0; i < avail.length; i++) {
        const a = avail[i];
        if (wb.has(a) || league.teams[a].scheduleIds.length >= targetConfGames) continue;
        for (let j = i + 1; j < avail.length; j++) {
          const b = avail[j];
          if (wb.has(b) || league.teams[b].scheduleIds.length >= targetConfGames) continue;
          const key = [a, b].sort().join('_');
          if (pairUsed.has(key)) continue;
          const homeFirst = (w + i) % 2 === 0;
          if (addGame(w, homeFirst ? a : b, homeFirst ? b : a, 'Conference')) {
            pairUsed.add(key);
            break;
          }
        }
      }
    }
  }

  // 3. Fill remaining empty slots across weeks 1..12 with OOC matchups
  for (let w = 1; w <= 12; w++) {
    const wb = busy.get(w)!;
    const avail = Object.keys(league.teams).filter((a) => !wb.has(a));
    avail.sort(() => Math.random() - 0.5);
    for (let i = 0; i + 1 < avail.length; i += 2) {
      const a = avail[i];
      const b = avail[i + 1];
      const sameConf = league.teams[a].conference === league.teams[b].conference && league.teams[a].conference !== 'Independent';
      addGame(w, a, b, sameConf ? 'Conference' : 'OOC');
    }
  }

  // Sort each team's schedule by week
  for (const t of allTeams) {
    t.scheduleIds.sort((idA, idB) => league.games[idA].week - league.games[idB].week);
  }
}

export function setPreseasonProjections(league: League): void {
  const teams = Object.values(league.teams);
  const scored = teams.map((t) => ({
    abbr: t.abbr,
    score: t.teamPrestige * 1.1 + t.teamOffTalent * 0.6 + t.teamDefTalent * 0.6 + t.coach.ratOvr * 0.25,
  }));
  scored.sort((a, b) => b.score - a.score);
  scored.forEach((item, idx) => {
    const t = league.teams[item.abbr];
    t.projectedPollRank = idx + 1;
    t.projectedWins = clamp(Math.round(11 - (idx / teams.length) * 8), 2, 11);
  });
}

export function setTeamRanks(league: League): void {
  const teams = Object.values(league.teams);

  // Compute SOS & SOW
  for (const t of teams) {
    let sosSum = 0;
    let sosCount = 0;
    let sowSum = 0;
    for (const gid of t.scheduleIds) {
      const g = league.games[gid];
      if (!g || g.gameName === 'BYE WEEK') continue;
      const oppAbbr = g.homeAbbr === t.abbr ? g.awayAbbr : g.homeAbbr;
      const opp = league.teams[oppAbbr];
      if (!opp) continue;
      sosSum += opp.teamPrestige + opp.wins * 6;
      sosCount++;
      if (g.hasPlayed) {
        const won = (g.homeAbbr === t.abbr && g.homeScore > g.awayScore) || (g.awayAbbr === t.abbr && g.awayScore > g.homeScore);
        if (won) {
          sowSum += opp.teamPrestige + opp.wins * 10;
        }
      }
    }
    t.teamSOS = sosCount > 0 ? Math.round(sosSum / sosCount) : 50;
    t.teamStrengthOfWins = sowSum;

    const gamesPlayed = t.wins + t.losses;
    const ppg = gamesPlayed > 0 ? t.teamPoints / gamesPlayed : 0;
    const oppg = gamesPlayed > 0 ? t.teamOppPoints / gamesPlayed : 0;
    const conf = league.conferences.find((c) => c.confName === t.conference);
    const confBonus = conf ? conf.confPrestige * 0.25 : 10;

    if (gamesPlayed === 0) {
      t.teamPollScore = Math.round((t.teamPrestige * 0.7 + t.teamOffTalent * 0.4 + t.teamDefTalent * 0.4 + confBonus) * 10) / 10;
    } else {
      const winScore = t.wins * 24 - t.losses * 18;
      const mov = clamp((ppg - oppg) * 0.85, -18, 22);
      const sosBonus = t.teamSOS * 0.28 + t.teamStrengthOfWins * 0.04;
      const talentBase = (t.teamOffTalent + t.teamDefTalent) * 0.25 + t.teamPrestige * 0.18 + confBonus * 0.4;
      const bowlBonuses = (t.confChampion === 'CC' ? 8 : 0) + (t.natChampWL === 'NCW' ? 40 : 0);
      t.teamPollScore = Math.round((winScore + mov + sosBonus + talentBase + bowlBonuses) * 10) / 10;
    }
  }

  const rankBy = (cmp: (a: Team, b: Team) => number, setter: (t: Team, rank: number) => void) => {
    const arr = [...teams].sort(cmp);
    arr.forEach((t, i) => setter(t, i + 1));
    return arr;
  };

  const pollSorted = rankBy((a, b) => b.teamPollScore - a.teamPollScore, (t, r) => (t.rankTeamPollScore = r));
  league.teamOrder = pollSorted.map((t) => t.abbr);

  rankBy((a, b) => b.teamPrestige - a.teamPrestige, (t, r) => (t.rankTeamPrestige = r));
  rankBy((a, b) => b.teamSOS - a.teamSOS, (t, r) => (t.rankTeamSOS = r));
  rankBy((a, b) => b.teamStrengthOfWins - a.teamStrengthOfWins, (t, r) => (t.rankTeamStrengthOfWins = r));
  rankBy(
    (a, b) => b.teamPoints / Math.max(1, b.wins + b.losses) - a.teamPoints / Math.max(1, a.wins + a.losses),
    (t, r) => (t.rankTeamPoints = r)
  );
  rankBy(
    (a, b) => a.teamOppPoints / Math.max(1, a.wins + a.losses) - b.teamOppPoints / Math.max(1, b.wins + b.losses),
    (t, r) => (t.rankTeamOppPoints = r)
  );
  rankBy(
    (a, b) => b.teamYards / Math.max(1, b.wins + b.losses) - a.teamYards / Math.max(1, a.wins + a.losses),
    (t, r) => (t.rankTeamYards = r)
  );
  rankBy(
    (a, b) => a.teamOppYards / Math.max(1, a.wins + a.losses) - b.teamOppYards / Math.max(1, b.wins + b.losses),
    (t, r) => (t.rankTeamOppYards = r)
  );
  rankBy(
    (a, b) => b.teamPassYards / Math.max(1, b.wins + b.losses) - a.teamPassYards / Math.max(1, a.wins + a.losses),
    (t, r) => (t.rankTeamPassYards = r)
  );
  rankBy(
    (a, b) => b.teamRushYards / Math.max(1, b.wins + b.losses) - a.teamRushYards / Math.max(1, a.wins + a.losses),
    (t, r) => (t.rankTeamRushYards = r)
  );
  rankBy(
    (a, b) => a.teamOppPassYards / Math.max(1, a.wins + a.losses) - b.teamOppPassYards / Math.max(1, b.wins + b.losses),
    (t, r) => (t.rankTeamOppPassYards = r)
  );
  rankBy(
    (a, b) => a.teamOppRushYards / Math.max(1, a.wins + a.losses) - b.teamOppRushYards / Math.max(1, b.wins + b.losses),
    (t, r) => (t.rankTeamOppRushYards = r)
  );
  rankBy((a, b) => b.teamTODiff - a.teamTODiff, (t, r) => (t.rankTeamTODiff = r));
  rankBy((a, b) => b.teamOffTalent - a.teamOffTalent, (t, r) => (t.rankTeamOffTalent = r));
  rankBy((a, b) => b.teamDefTalent - a.teamDefTalent, (t, r) => (t.rankTeamDefTalent = r));
  rankBy((a, b) => b.teamDisciplineScore - a.teamDisciplineScore, (t, r) => (t.rankTeamDisciplineScore = r));
  rankBy((a, b) => b.teamBudget - a.teamBudget, (t, r) => (t.rankTeamBudget = r));
  rankBy((a, b) => b.teamFacilities - a.teamFacilities, (t, r) => (t.rankTeamFacilities = r));
  rankBy((a, b) => b.teamChemistry - a.teamChemistry, (t, r) => (t.rankTeamChemistry = r));
}

export function getSortedConferenceTeams(league: League, conf: Conference): Team[] {
  return conf.confTeams
    .map((a) => league.teams[a])
    .filter(Boolean)
    .sort((a, b) => {
      if (b.confWins !== a.confWins) return b.confWins - a.confWins;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.rankTeamPollScore - b.rankTeamPollScore;
    });
}

function scheduleConferenceChampionships(league: League): void {
  const week = 13;
  league.newsStories[week] = league.newsStories[week] || [];
  for (const conf of league.conferences) {
    if (conf.confName === 'Independent' || conf.confTeams.length < 6) continue;
    const sorted = getSortedConferenceTeams(league, conf);
    const t1 = sorted[0];
    const t2 = sorted[1];
    if (!t1 || !t2) continue;

    const id = nextId('ccg');
    const gm: Game = {
      id,
      homeAbbr: t1.abbr,
      awayAbbr: t2.abbr,
      gameName: `${conf.confName} Championship`,
      week,
      hasPlayed: false,
      homeScore: 0,
      awayScore: 0,
      homeQScore: [0, 0, 0, 0, 0],
      awayQScore: [0, 0, 0, 0, 0],
      numOT: 0,
      homeYards: 0,
      awayYards: 0,
      homePassYards: 0,
      awayPassYards: 0,
      homeRushYards: 0,
      awayRushYards: 0,
      homeTOs: 0,
      awayTOs: 0,
      homePollRankAtGame: t1.rankTeamPollScore,
      awayPollRankAtGame: t2.rankTeamPollScore,
      gameEventLog: '',
      homeBox: [],
      awayBox: [],
    };
    league.games[id] = gm;
    conf.ccgGameId = id;
    t1.scheduleIds.push(id);
    t2.scheduleIds.push(id);
    league.newsStories[week].push(
      `${conf.confName} Championship Set>#${t2.rankTeamPollScore} ${t2.name} (${t2.wins}-${t2.losses}) vs #${t1.rankTeamPollScore} ${t1.name} (${t1.wins}-${t1.losses}) for the ${conf.confName} crown!`
    );
  }
}

function scheduleBowlsAndPlayoffs(league: League): void {
  const week = 14;
  league.newsStories[week] = league.newsStories[week] || [];

  const eligible = league.teamOrder
    .map((a) => league.teams[a])
    .filter((t) => !t.bowlBan);

  // Top 4 CFP Semifinals
  const cfpSeeds = eligible.slice(0, 4);
  const createPostseasonGame = (home: Team, away: Team, gameName: string) => {
    const id = nextId('bowl');
    const gm: Game = {
      id,
      homeAbbr: home.abbr,
      awayAbbr: away.abbr,
      gameName,
      week,
      hasPlayed: false,
      homeScore: 0,
      awayScore: 0,
      homeQScore: [0, 0, 0, 0, 0],
      awayQScore: [0, 0, 0, 0, 0],
      numOT: 0,
      homeYards: 0,
      awayYards: 0,
      homePassYards: 0,
      awayPassYards: 0,
      homeRushYards: 0,
      awayRushYards: 0,
      homeTOs: 0,
      awayTOs: 0,
      homePollRankAtGame: home.rankTeamPollScore,
      awayPollRankAtGame: away.rankTeamPollScore,
      gameEventLog: '',
      homeBox: [],
      awayBox: [],
    };
    league.games[id] = gm;
    home.scheduleIds.push(id);
    away.scheduleIds.push(id);
  };

  if (cfpSeeds.length === 4) {
    createPostseasonGame(cfpSeeds[0], cfpSeeds[3], 'CFP Semi-Final (1 vs 4)');
    createPostseasonGame(cfpSeeds[1], cfpSeeds[2], 'CFP Semi-Final (2 vs 3)');
    league.newsStories[week].push(
      `CFP Playoff Bracket Set!>#1 ${cfpSeeds[0].name} vs #4 ${cfpSeeds[3].name} and #2 ${cfpSeeds[1].name} vs #3 ${cfpSeeds[2].name} in the National Semifinals!`
    );
  }

  // Remaining Bowl Games (up to bowlNames.length, picking teams with >= 6 wins or top remaining)
  const bowlCandidates = eligible.slice(4).filter((t) => t.wins >= 6 || eligible.indexOf(t) < 64);
  let bowlIdx = 0;
  for (let i = 0; i + 1 < bowlCandidates.length && bowlIdx < league.bowlNames.length; i += 2) {
    const t1 = bowlCandidates[i];
    const t2 = bowlCandidates[i + 1];
    const bName = league.bowlNames[bowlIdx++];
    t1.bowlName = bName;
    t2.bowlName = bName;
    createPostseasonGame(t1, t2, bName);
  }
}

function scheduleNationalChampionship(league: League): void {
  const week = 15;
  league.newsStories[week] = league.newsStories[week] || [];
  const semis = Object.values(league.games).filter((g) => g.week === 14 && g.gameName.startsWith('CFP Semi-Final'));
  if (semis.length < 2) return;

  const winner1 = semis[0].homeScore > semis[0].awayScore ? league.teams[semis[0].homeAbbr] : league.teams[semis[0].awayAbbr];
  const loser1 = semis[0].homeScore > semis[0].awayScore ? league.teams[semis[0].awayAbbr] : league.teams[semis[0].homeAbbr];
  const winner2 = semis[1].homeScore > semis[1].awayScore ? league.teams[semis[1].homeAbbr] : league.teams[semis[1].awayAbbr];
  const loser2 = semis[1].homeScore > semis[1].awayScore ? league.teams[semis[1].awayAbbr] : league.teams[semis[1].homeAbbr];

  loser1.semiFinalWL = 'SFL';
  loser2.semiFinalWL = 'SFL';
  winner1.semiFinalWL = 'SFW';
  winner2.semiFinalWL = 'SFW';

  const id = nextId('ncg');
  const gm: Game = {
    id,
    homeAbbr: winner1.abbr,
    awayAbbr: winner2.abbr,
    gameName: 'National Championship',
    week,
    hasPlayed: false,
    homeScore: 0,
    awayScore: 0,
    homeQScore: [0, 0, 0, 0, 0],
    awayQScore: [0, 0, 0, 0, 0],
    numOT: 0,
    homeYards: 0,
    awayYards: 0,
    homePassYards: 0,
    awayPassYards: 0,
    homeRushYards: 0,
    awayRushYards: 0,
    homeTOs: 0,
    awayTOs: 0,
    homePollRankAtGame: winner1.rankTeamPollScore,
    awayPollRankAtGame: winner2.rankTeamPollScore,
    gameEventLog: '',
    homeBox: [],
    awayBox: [],
  };
  league.games[id] = gm;
  winner1.scheduleIds.push(id);
  winner2.scheduleIds.push(id);
  league.newsStories[week].push(
    `National Championship Preview!>#${winner1.rankTeamPollScore} ${winner1.name} (${winner1.wins}-${winner1.losses}) battles #${winner2.rankTeamPollScore} ${winner2.name} (${winner2.wins}-${winner2.losses}) for the National Title!`
  );
}

export function advanceWeek(league: League): { userGamePlayed: Game | null } {
  if (league.phase === 'PRESEASON') {
    league.currentWeek = 1;
    league.phase = 'REGULAR_SEASON';
  } else if (league.phase === 'REGULAR_SEASON' && league.currentWeek <= 12) {
    // Simulate current week games
    // Wait: if we just entered week 1 from preseason, don't simulate immediately unless user clicked Play Week during week 1
  }

  const targetWeek = league.currentWeek;
  const gamesThisWeek = Object.values(league.games).filter((g) => g.week === targetWeek && !g.hasPlayed);
  let userGamePlayed: Game | null = null;

  league.newsStories[targetWeek] = league.newsStories[targetWeek] || [];
  league.weeklyScores[targetWeek] = league.weeklyScores[targetWeek] || [];

  for (const gm of gamesThisWeek) {
    simulateGame(gm, league);
    const home = league.teams[gm.homeAbbr];
    const away = league.teams[gm.awayAbbr];
    if (gm.homeAbbr === league.userTeamAbbr || gm.awayAbbr === league.userTeamAbbr) {
      userGamePlayed = gm;
    }
    const homePrefix = gm.homePollRankAtGame <= 25 ? `#${gm.homePollRankAtGame} ` : '';
    const awayPrefix = gm.awayPollRankAtGame <= 25 ? `#${gm.awayPollRankAtGame} ` : '';
    league.weeklyScores[targetWeek].push(
      `${awayPrefix}${away.abbr} ${gm.awayScore} @ ${homePrefix}${home.abbr} ${gm.homeScore} (${gm.gameName})`
    );

    // Upset news
    if (gm.homeScore < gm.awayScore && gm.homePollRankAtGame <= 10 && gm.awayPollRankAtGame > 25) {
      league.newsStories[targetWeek].push(
        `MAJOR UPSET!>${away.name} stuns #${gm.homePollRankAtGame} ${home.name}, ${gm.awayScore}-${gm.homeScore}!`
      );
    } else if (gm.awayScore < gm.homeScore && gm.awayPollRankAtGame <= 10 && gm.homePollRankAtGame > 25) {
      league.newsStories[targetWeek].push(
        `MAJOR UPSET!>${home.name} knocks off #${gm.awayPollRankAtGame} ${away.name}, ${gm.homeScore}-${gm.awayScore}!`
      );
    }

    // Bowl & CCG tallies
    if (targetWeek === 13) {
      const winner = gm.homeScore > gm.awayScore ? home : away;
      const loser = gm.homeScore > gm.awayScore ? away : home;
      winner.confChampion = 'CC';
      winner.totalCCs += 1;
      loser.totalCCLosses += 1;
      winner.coach.confchamp += 1;
    } else if (targetWeek === 14) {
      const winner = gm.homeScore > gm.awayScore ? home : away;
      const loser = gm.homeScore > gm.awayScore ? away : home;
      winner.bowlWL = 'W';
      loser.bowlWL = 'L';
      winner.totalBowls += 1;
      loser.totalBowlLosses += 1;
      winner.coach.bowlwins += 1;
      loser.coach.bowllosses += 1;
    } else if (targetWeek === 15) {
      const winner = gm.homeScore > gm.awayScore ? home : away;
      const loser = gm.homeScore > gm.awayScore ? away : home;
      winner.natChampWL = 'NCW';
      loser.natChampWL = 'NCL';
      winner.totalNCs += 1;
      loser.totalNCLosses += 1;
      winner.coach.natchamp += 1;
    }
  }

  setTeamRanks(league);

  if (targetWeek < 12) {
    league.currentWeek += 1;
    league.phase = 'REGULAR_SEASON';
  } else if (targetWeek === 12) {
    scheduleConferenceChampionships(league);
    league.currentWeek = 13;
    league.phase = 'CONF_CHAMPIONSHIP';
  } else if (targetWeek === 13) {
    scheduleBowlsAndPlayoffs(league);
    league.currentWeek = 14;
    league.phase = 'BOWLS';
  } else if (targetWeek === 14) {
    scheduleNationalChampionship(league);
    league.currentWeek = 15;
    league.phase = 'PLAYOFFS_NCG';
  } else {
    finalizeSeasonAndAwards(league);
    league.phase = 'POSTSEASON_SUMMARY';
  }

  return { userGamePlayed };
}

function finalizeSeasonAndAwards(league: League): void {
  const teams = Object.values(league.teams);
  const allPlayers: { player: Player; team: Team; score: number }[] = [];

  for (const t of teams) {
    const conf = league.conferences.find((c) => c.confName === t.conference);
    const confPres = conf ? conf.confPrestige : 50;
    for (const p of t.roster) {
      if (p.seasonStats.gamesPlayed === 0) continue;
      const score = getHeismanScore(p, confPres) + t.wins * 40;
      allPlayers.push({ player: p, team: t, score });
    }
  }

  const offPositions = new Set<Position>(['QB', 'RB', 'WR', 'TE']);
  const defPositions = new Set<Position>(['DL', 'LB', 'CB', 'S']);

  const offCands = allPlayers.filter((x) => offPositions.has(x.player.position)).sort((a, b) => b.score - a.score);
  const defCands = allPlayers.filter((x) => defPositions.has(x.player.position)).sort((a, b) => b.score - a.score);
  const frCands = allPlayers.filter((x) => x.player.year === 1).sort((a, b) => b.score - a.score);

  const heismanEntry = offCands[0] || null;
  if (heismanEntry) {
    heismanEntry.player.wonHeisman = true;
    heismanEntry.player.careerHeismans += 1;
  }
  const defEntry = defCands[0] || null;
  const frEntry = frCands[0] || null;
  if (frEntry) {
    frEntry.player.wonTopFreshman = true;
    frEntry.player.careerTopFreshman += 1;
  }

  // Coach of the Year
  const coachCands = teams
    .map((t) => ({ team: t, coach: t.coach, score: getCoachScore(t.coach, t) }))
    .sort((a, b) => b.score - a.score);
  const coty = coachCands[0] || null;
  if (coty) {
    coty.coach.wonTopHC = true;
    coty.coach.awards += 1;
  }

  // All-Americans (top 22 1st team, next 22 2nd team across positions)
  const aaList: SeasonAwards['allAmericans'] = [];
  const aaCounts: Record<Position, number> = { QB: 1, RB: 2, WR: 3, TE: 1, OL: 5, K: 1, DL: 4, LB: 3, CB: 3, S: 2 };
  for (const pos of POSITION_LIST) {
    const posPlayers = allPlayers.filter((x) => x.player.position === pos).sort((a, b) => b.score - a.score);
    const need = aaCounts[pos];
    posPlayers.slice(0, need * 2).forEach((entry, idx) => {
      const teamNum: 1 | 2 = idx < need ? 1 : 2;
      if (teamNum === 1) {
        entry.player.wonAllAmerican = true;
        entry.player.careerAllAmerican += 1;
        entry.team.coach.allamericans += 1;
      }
      aaList.push({
        team: teamNum,
        name: entry.player.name,
        pos: entry.player.position,
        year: getYearStr(entry.player.year),
        teamAbbr: entry.team.abbr,
        ovr: entry.player.ratOvr,
      });
    });
  }

  // All-Freshmen
  const allFreshmen: SeasonAwards['allFreshmen'] = frCands.slice(0, 12).map((x) => {
    x.player.wonAllFreshman = true;
    x.player.careerAllFreshman += 1;
    return {
      name: x.player.name,
      pos: x.player.position,
      ovr: x.player.ratOvr,
      teamAbbr: x.team.abbr,
    };
  });

  // 7-round NFL Mock Draft (top graduating seniors + elite juniors)
  const draftEligible = teams
    .flatMap((t) => t.roster.map((p) => ({ player: p, team: t })))
    .filter(({ player }) => player.year >= 4 || (player.year === 3 && player.ratOvr >= 88))
    .sort((a, b) => b.player.ratOvr - a.player.ratOvr)
    .slice(0, 64);

  const mockDraft: SeasonAwards['mockDraft'] = draftEligible.map(({ player, team }, idx) => ({
    round: Math.floor(idx / 32) + 1,
    pick: (idx % 32) + 1,
    nflTeam: PRO_TEAMS[idx % PRO_TEAMS.length],
    name: player.name,
    pos: player.position,
    year: getYearStr(player.year),
    teamAbbr: team.abbr,
    ovr: player.ratOvr,
  }));

  const awards: SeasonAwards = {
    heisman: heismanEntry
      ? {
          name: heismanEntry.player.name,
          pos: heismanEntry.player.position,
          teamAbbr: heismanEntry.team.abbr,
          stats: getPlayerStatSummary(heismanEntry.player),
          score: heismanEntry.score,
        }
      : null,
    heismanTop5: offCands.slice(0, 5).map((x) => ({
      name: x.player.name,
      pos: x.player.position,
      teamAbbr: x.team.abbr,
      stats: getPlayerStatSummary(x.player),
      score: x.score,
    })),
    defPOTY: defEntry
      ? {
          name: defEntry.player.name,
          pos: defEntry.player.position,
          teamAbbr: defEntry.team.abbr,
          stats: getPlayerStatSummary(defEntry.player),
          score: defEntry.score,
        }
      : null,
    defPOTYTop5: defCands.slice(0, 5).map((x) => ({
      name: x.player.name,
      pos: x.player.position,
      teamAbbr: x.team.abbr,
      stats: getPlayerStatSummary(x.player),
      score: x.score,
    })),
    topFreshman: frEntry
      ? {
          name: frEntry.player.name,
          pos: frEntry.player.position,
          teamAbbr: frEntry.team.abbr,
          stats: getPlayerStatSummary(frEntry.player),
          score: frEntry.score,
        }
      : null,
    coachOfYear: coty
      ? {
          name: coty.coach.name,
          teamAbbr: coty.team.abbr,
          record: `${coty.team.wins}-${coty.team.losses}`,
          score: coty.score,
        }
      : null,
    allAmericans: aaList,
    allFreshmen,
    mockDraft,
  };
  league.seasonAwards = awards;

  // Poll History & League History
  const top25 = league.teamOrder.slice(0, 25).map((a, i) => {
    const tm = league.teams[a];
    return `#${i + 1} ${tm.name} (${tm.wins}-${tm.losses})`;
  });
  league.pollHistory.unshift({ year: league.year, top25 });

  const ncGame = Object.values(league.games).find((g) => g.week === 15);
  if (ncGame) {
    const ncWin = ncGame.homeScore > ncGame.awayScore ? league.teams[ncGame.homeAbbr] : league.teams[ncGame.awayAbbr];
    const ncLose = ncGame.homeScore > ncGame.awayScore ? league.teams[ncGame.awayAbbr] : league.teams[ncGame.homeAbbr];
    league.leagueHistory.unshift(
      `${league.year} | Nat Champ: ${ncWin.name} (${ncWin.wins}-${ncWin.losses}) def. ${ncLose.name} ${Math.max(ncGame.homeScore, ncGame.awayScore)}-${Math.min(ncGame.homeScore, ncGame.awayScore)} | POTY: ${awards.heisman?.name || 'N/A'} (${awards.heisman?.teamAbbr || ''})`
    );
  }

  // Update Prestige & Records & Team History
  for (const t of teams) {
    const gp = Math.max(1, t.wins + t.losses);
    checkRecord(league.leagueRecords, 'Team PPG', Math.round((t.teamPoints / gp) * 10) / 10, t.name, t.abbr, league.year);
    checkRecord(league.leagueRecords, 'Team Opp PPG', Math.round((t.teamOppPoints / gp) * 10) / 10, t.name, t.abbr, league.year, true);
    checkRecord(league.leagueRecords, 'Team YPG', Math.round((t.teamYards / gp) * 10) / 10, t.name, t.abbr, league.year);
    checkRecord(league.leagueRecords, 'Team Opp YPG', Math.round((t.teamOppYards / gp) * 10) / 10, t.name, t.abbr, league.year, true);
    checkRecord(league.leagueRecords, 'Team TO Diff', t.teamTODiff, t.name, t.abbr, league.year);

    checkRecord(t.teamRecords, 'Team PPG', Math.round((t.teamPoints / gp) * 10) / 10, t.name, t.abbr, league.year);
    checkRecord(t.teamRecords, 'Team Opp PPG', Math.round((t.teamOppPoints / gp) * 10) / 10, t.name, t.abbr, league.year, true);
    checkRecord(t.teamRecords, 'Team YPG', Math.round((t.teamYards / gp) * 10) / 10, t.name, t.abbr, league.year);

    for (const p of t.roster) {
      const s = p.seasonStats;
      if (s.passYards > 0) {
        checkRecord(league.leagueRecords, 'Pass Yards', s.passYards, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Pass TDs', s.passTD, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(t.teamRecords, 'Pass Yards', s.passYards, p.name, t.abbr, league.year);
        checkRecord(t.teamRecords, 'Pass TDs', s.passTD, p.name, t.abbr, league.year);
      }
      if (s.rushYards > 0) {
        checkRecord(league.leagueRecords, 'Rush Yards', s.rushYards, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Rush TDs', s.rushTD, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(t.teamRecords, 'Rush Yards', s.rushYards, p.name, t.abbr, league.year);
        checkRecord(t.teamRecords, 'Rush TDs', s.rushTD, p.name, t.abbr, league.year);
      }
      if (s.recYards > 0) {
        checkRecord(league.leagueRecords, 'Receptions', s.receptions, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Rec Yards', s.recYards, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Rec TDs', s.recTD, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(t.teamRecords, 'Rec Yards', s.recYards, p.name, t.abbr, league.year);
      }
      if (s.tackles > 0) {
        checkRecord(league.leagueRecords, 'Tackles', s.tackles, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Sacks', s.sacks, `${t.abbr} ${p.name}`, t.abbr, league.year);
        checkRecord(league.leagueRecords, 'Interceptions', s.interceptions, `${t.abbr} ${p.name}`, t.abbr, league.year);
      }
      if (s.fgMade > 0) {
        checkRecord(league.leagueRecords, 'Field Goals', s.fgMade, `${t.abbr} ${p.name}`, t.abbr, league.year);
      }
    }

    // Prestige calculation (from Team.calcSeasonPrestige)
    let goal = t.projectedPollRank;
    if (goal > teams.length * 0.875) goal = Math.floor(teams.length * 0.875);
    if (goal <= teams.length * 0.125) goal = Math.floor(teams.length * 0.125);
    const diffExpected = goal - t.rankTeamPollScore;
    let perfPts = !t.bowlBan && !t.penalized ? Math.round(diffExpected / 7.5) : 0;
    if (perfPts < t.wins - t.projectedWins) perfPts += 1;
    let ccPts = t.confChampion === 'CC' ? 1 : 0;
    let ncwPts = 0;
    if (t.natChampWL === 'NCW') ncwPts = t.rankTeamPrestige <= 5 ? 2 : 3;
    else if (t.natChampWL === 'NCL' || t.semiFinalWL === 'SFL') ncwPts = 1;
    let nflPts = 0;
    if (t.rankTeamPrestige > teams.length * 0.6) {
      nflPts = Math.min(3, t.roster.filter((p) => p.year === 4 && p.ratOvr >= 90).length);
    }
    const startPrestige = t.teamPrestigeStart;
    const newPrestige = clamp(startPrestige + perfPts + ccPts + ncwPts + nflPts + t.disciplinePts, 20, 99);
    t.teamPrestige = newPrestige;
    t.totalWins += t.wins;
    t.totalLosses += t.losses;

    const tags = [
      t.confChampion === 'CC' ? 'CC' : '',
      t.natChampWL === 'NCW' ? 'NC' : t.semiFinalWL === 'SFL' ? 'CFP' : t.bowlName ? `${t.bowlName} (${t.bowlWL})` : '',
    ]
      .filter(Boolean)
      .join(' • ');
    t.teamHistory.unshift(
      `${league.year}: #${t.rankTeamPollScore} (${t.wins}-${t.losses}) | Pres: ${newPrestige} | HC: ${t.coach.name}${tags ? ` | ${tags}` : ''}`
    );

    t.lastPrestigeBreakdown = {
      startPrestige,
      newPrestige,
      perfPts,
      ccPts,
      ncwPts,
      nflPts,
      disPts: t.disciplinePts,
      fired: false,
      newContract: false,
    };
  }
}

export function enterOffseasonAndRecruiting(league: League): void {
  const teams = Object.values(league.teams);
  const avgYards = teams.reduce((a, t) => a + t.teamYards, 0) / Math.max(1, teams.length);
  const avgOffTal = teams.reduce((a, t) => a + t.teamOffTalent, 0) / Math.max(1, teams.length);
  const avgDefTal = teams.reduce((a, t) => a + t.teamDefTalent, 0) / Math.max(1, teams.length);

  // TV Contracts & Conference Prestige
  for (const conf of league.conferences) {
    if (conf.confTeams.length > 0) {
      conf.confPrestige = Math.round(
        conf.confTeams.reduce((acc, a) => acc + league.teams[a].teamPrestige, 0) / conf.confTeams.length
      );
    }
    if (league.enableTV && conf.confName !== 'Independent') {
      if (conf.confTV && conf.confTVContract > 0) {
        conf.confTVContract -= 1;
        for (const a of conf.confTeams) {
          league.teams[a].teamBudget += conf.confTVBonus;
        }
        if (conf.confTVContract <= 0) {
          conf.confTV = Math.random() < 0.65;
          conf.confTVContract = conf.confTV ? randInt(4, 8) : 0;
          conf.confTVBonus = conf.confTV ? Math.round(conf.confPrestige * 15) : 0;
        }
      } else if (Math.random() < 0.4) {
        conf.confTV = true;
        conf.confTVContract = randInt(4, 7);
        conf.confTVBonus = Math.round(conf.confPrestige * 12);
      }
    }
  }

  // Advance assistant coaches, generate staff-market offers, and resolve CPU movement.
  advanceCoachingStaffSeason(league);

  // Advance Coaches & Check Contracts
  let userFired = false;
  let userContractExpired = false;

  for (const t of teams) {
    const hc = t.coach;
    const oldOvr = getHCOverall(hc);
    const coachingTreeRecord = league.coachingTree.find((entry) => entry.coachId === hc.id);
    if (coachingTreeRecord) {
      coachingTreeRecord.headCoachWins += hc.teamWins;
      coachingTreeRecord.headCoachLosses += hc.teamLosses;
    }
    const prestigeDiff = t.teamPrestige - t.teamPrestigeStart;
    hc.age += 1;
    hc.year += 1;
    hc.contractYear += 1;
    hc.wins += hc.teamWins;
    hc.losses += hc.teamLosses;
    hc.cumulativePrestige += prestigeDiff;

    const offPts = ((t.teamYards - avgYards) / Math.max(1, avgYards) + (t.teamOffTalent - avgOffTal) / Math.max(1, avgOffTal)) * 4;
    const defPts = ((avgYards - t.teamOppYards) / Math.max(1, avgYards) + (t.teamDefTalent - avgDefTal) / Math.max(1, avgDefTal)) * 4;
    hc.ratOff = clamp(Math.round(hc.ratOff + (2 * prestigeDiff + offPts) / 4), 25, 95);
    hc.ratDef = clamp(Math.round(hc.ratDef + (2 * prestigeDiff + defPts) / 4), 25, 95);
    hc.ratTalent = clamp(Math.round(hc.ratTalent + (2 * prestigeDiff) / 3), 25, 95);
    hc.ratOvr = getHCOverall(hc);
    hc.ratImprovement = hc.ratOvr - oldOvr;
    hc.history.unshift(`${league.year} (${t.abbr}): ${t.wins}-${t.losses}, Pres ${t.teamPrestige}`);

    checkRecord(league.leagueRecords, 'Coach Wins', hc.wins, `${hc.name} (${t.abbr})`, t.abbr, league.year);
    checkRecord(league.leagueRecords, 'National Championships', hc.natchamp, hc.name, t.abbr, league.year);
    checkRecord(league.leagueRecords, 'Conf Championships', hc.confchamp, hc.name, t.abbr, league.year);

    if (t.userControlled && league.gameMode !== 'DYNASTY') {
      const totalPDiff = t.teamPrestige - hc.baselinePrestige;
      if (hc.contractYear >= hc.contractLength) {
        if (totalPDiff < -5 && t.wins < 5) {
          userFired = true;
          if (t.lastPrestigeBreakdown) t.lastPrestigeBreakdown.fired = true;
        } else {
          userContractExpired = true;
          hc.contractYear = 0;
          hc.baselinePrestige = t.teamPrestige;
          if (t.lastPrestigeBreakdown) t.lastPrestigeBreakdown.newContract = true;
        }
      } else if (totalPDiff < -10 && t.wins <= 3) {
        userFired = true;
        if (t.lastPrestigeBreakdown) t.lastPrestigeBreakdown.fired = true;
      }
    } else if (!t.userControlled) {
      if ((hc.age > 68 && !league.neverRetire && Math.random() < 0.35) || (t.wins <= 2 && Math.random() < 0.3)) {
        hc.retired = hc.age > 68;
        const newCoach = promoteAssistantToHeadCoach(league, t);
        t.coach = newCoach;
      }
    }
  }

  // Graduate Seniors, Hall of Fame, Transfers, Offseason Player Progression
  const graduatingSummary: string[] = [];
  const transferSummary: string[] = [];
  const transferPortal: Recruit[] = [];

  for (const t of teams) {
    const nextRoster: Player[] = [];
    const avgChem = 75;
    for (const p of t.roster) {
      // Accumulate career stats
      const cs = p.careerStats;
      const ss = p.seasonStats;
      cs.gamesStarted += ss.gamesStarted;
      cs.gamesPlayed += ss.gamesPlayed;
      cs.wins += ss.wins;
      cs.passAtt += ss.passAtt;
      cs.passComp += ss.passComp;
      cs.passYards += ss.passYards;
      cs.passTD += ss.passTD;
      cs.passInt += ss.passInt;
      cs.rushAtt += ss.rushAtt;
      cs.rushYards += ss.rushYards;
      cs.rushTD += ss.rushTD;
      cs.receptions += ss.receptions;
      cs.recYards += ss.recYards;
      cs.recTD += ss.recTD;
      cs.tackles += ss.tackles;
      cs.sacks += ss.sacks;
      cs.interceptions += ss.interceptions;
      cs.defended += ss.defended;
      cs.fgAtt += ss.fgAtt;
      cs.fgMade += ss.fgMade;

      p.isInjured = false;
      p.injury = null;
      p.isSuspended = false;
      p.weeksSuspended = 0;

      // Redshirt advancement
      if (p.isRedshirt || p.isMedicalRS) {
        p.isRedshirt = false;
        p.isMedicalRS = false;
        p.wasRedshirt = true;
      } else {
        p.year += 1;
      }

      const earlyNFL = p.year === 4 && p.ratOvr >= 90 && Math.random() < 0.45;
      if (p.year >= 5 || earlyNFL) {
        if (t.userControlled) {
          graduatingSummary.push(
            `${p.position} ${p.name} (${earlyNFL ? 'Declared Early for NFL' : 'Graduated'}) — Ovr ${p.ratOvr}`
          );
        }
        // Hall of Fame check
        if (p.careerHeismans > 0 || p.careerAllAmerican >= 2 || (p.ratOvr >= 93 && p.careerStats.gamesStarted >= 30)) {
          const entry = `${league.year}: ${p.position} ${p.name} (${t.abbr}) — Ovr ${p.ratOvr}${p.careerHeismans > 0 ? ' [POTY]' : ''}`;
          t.hallOfFame.unshift(entry);
          league.leagueHoF.unshift(entry);
        }
        continue;
      }

      // Transfer chance (bench players or low prestige)
      const transferChance = p.ratOvr >= 74 && p.seasonStats.gamesStarted === 0 && p.year >= 2 ? 0.08 : 0.015;
      if (!t.userControlled && Math.random() < transferChance && transferPortal.length < 25) {
        p.isTransfer = true;
        p.isGradTransfer = p.year === 4;
        transferPortal.push({
          player: p,
          cost: Math.max(40, Math.round(p.cost * 0.75)),
          isTransfer: true,
          isGradTransfer: p.isGradTransfer,
          previousTeam: t.abbr,
        });
        continue;
      }

      // Offseason progression
      const oldOvr = p.ratOvr;
      const positionCoach = getPositionCoachRating(t, p.position);
      const prog = Math.round(
        ((p.ratPot * 2 + t.coach.ratTalent + 3 * t.teamFacilities + (t.teamChemistry - avgChem) * 0.3) / 40) +
          (positionCoach - 70) / 60 +
          Math.random() * 3.5
      );
      const gain = clamp(prog, 1, 9);
      p.attr1 = clamp(p.attr1 + randInt(Math.max(0, gain - 2), gain + 1), 40, 99);
      p.attr2 = clamp(p.attr2 + randInt(Math.max(0, gain - 2), gain + 1), 40, 99);
      p.attr3 = clamp(p.attr3 + randInt(Math.max(0, gain - 2), gain + 1), 40, 99);
      p.attr4 = clamp(p.attr4 + randInt(Math.max(0, gain - 2), gain + 1), 40, 99);
      p.ratOvr = computePlayerOverall(p.position, p.attr1, p.attr2, p.attr3, p.attr4);
      p.ratImprovement = p.ratOvr - oldOvr;
      p.ratOvrStart = p.ratOvr;

      nextRoster.push(p);
    }
    t.roster = nextRoster;
    sortRosterByPosAndOvr(t.roster);
  }

  // Generate Coaching Offers if user was fired or contract expired
  league.wasFired = userFired;
  league.coachingOffers = [];
  if (league.gameMode !== 'DYNASTY' && (userFired || userContractExpired)) {
    const userTeam = league.teams[league.userTeamAbbr];
    const hcOvr = userTeam.coach.ratOvr;
    const pool = teams
      .filter((t) => t.abbr !== userTeam.abbr)
      .filter((t) => (userFired ? t.teamPrestige <= userTeam.teamPrestige + 5 : t.teamPrestige <= hcOvr + 15))
      .sort(() => Math.random() - 0.5)
      .slice(0, 8);
    league.coachingOffers = pool.map((t) => ({
      teamAbbr: t.abbr,
      teamName: t.name,
      conference: t.conference,
      prestige: t.teamPrestige,
      lastRecord: `${t.wins}-${t.losses}`,
      contractLength: 6,
      offTalent: t.teamOffTalent,
      defTalent: t.teamDefTalent,
    }));
  }

  // Build Recruiting Pool for User
  const userTeam = league.teams[league.userTeamAbbr];
  const needBonus = Math.max(0, (50 - userTeam.roster.length) * 28);
  const staffRecruiting = Object.values(userTeam.coachingStaff || {}).filter(Boolean).reduce((sum, coach) => sum + (coach?.recruiting || 70), 0) / Math.max(1, Object.values(userTeam.coachingStaff || {}).filter(Boolean).length);
  const coachBonus = Math.round(userTeam.coach.ratTalent * 3.5 + (staffRecruiting - 70) * 0.35);
  league.recruitingBudget = userTeam.teamPrestige * 15 + needBonus + coachBonus;
  league.recruitedPlayers = [];
  league.graduatingSummary = graduatingSummary;
  league.transferSummary = transferSummary;
  const existingFreshmen = ensureUpcomingFreshmanClass(league);
  league.recruitingPool = [...transferPortal, ...existingFreshmen].sort(
    (a, b) => b.player.ratOvr - a.player.ratOvr
  );

  if (userFired && league.coachingOffers.length > 0) {
    league.phase = 'COACH_CAROUSEL';
  } else {
    league.phase = 'RECRUITING';
  }
}

function promoteAssistantToHeadCoach(league: League, team: Team): HeadCoach {
  const candidate = getBestPromotionCandidate(team);
  if (!candidate) {
    const replacement = createHeadCoach(team.abbr, Math.max(1, Math.round(team.teamPrestige / 16)), team.teamPrestige, undefined, true);
    league.coachDatabase.push(replacement);
    return replacement;
  }

  const replacement = createHeadCoach(team.abbr, Math.max(1, Math.round(team.teamPrestige / 16)), team.teamPrestige, undefined, true, candidate.name);
  replacement.id = candidate.id;
  replacement.age = candidate.age;
  replacement.ratOff = clamp(Math.round(candidate.offense), 25, 95);
  replacement.ratDef = clamp(Math.round(candidate.defense), 25, 95);
  replacement.ratTalent = clamp(Math.round(candidate.development), 25, 95);
  replacement.ratDiscipline = clamp(Math.round(candidate.recruiting), 25, 95);
  replacement.ratOvr = getHCOverall(replacement);
  replacement.hiredFromRole = candidate.role;
  replacement.mentorCoachName = candidate.mentorCoachName;
  replacement.coachingTreeRoot = candidate.coachingTreeRoot || candidate.mentorCoachName;
  league.coachingTree.unshift(makeCoachingTreeEntry(candidate, team, team, league.year + 1));
  team.coachingStaff[candidate.role] = createAssistantCoach(candidate.role, team.abbr, replacement.name, team.teamPrestige);
  Object.values(team.coachingStaff).forEach((assistant) => {
    if (assistant) assistant.mentorCoachName = replacement.name;
  });
  league.coachDatabase.push(replacement);
  league.coachingStaffNews.unshift(`${league.year}: ${candidate.name} was promoted from ${candidate.role} to head coach at ${team.name}.`);
  return replacement;
}

export function generateFreshmanClass(
  refPrestige = 65,
  refLocation = 2,
  usedNames: Set<string> = new Set<string>()
): Recruit[] {
  const pool: Recruit[] = [];
  for (const pos of POSITION_LIST) {
    const count = pos === 'OL' || pos === 'DL' || pos === 'WR' ? 14 : 10;
    for (let i = 0; i < count; i++) {
      const starRoll = Math.random();
      const stars =
        starRoll < 0.08 ? 5 : starRoll < 0.24 ? 4 : starRoll < 0.58 ? 3 : starRoll < 0.85 ? 2 : 1;
      const player = createPlayer(pos, 1, stars, refPrestige, refLocation, usedNames);
      pool.push({
        player,
        cost: Math.max(20, player.cost),
        isTransfer: false,
        isGradTransfer: false,
      });
    }
  }
  pool.sort((a, b) => b.player.ratOvr - a.player.ratOvr);
  return pool;
}

export function ensureUpcomingFreshmanClass(league: League): Recruit[] {
  if (!league.upcomingFreshmanClass || league.upcomingFreshmanClass.length === 0) {
    const userTeam = league.teams[league.userTeamAbbr];
    const usedNames = new Set<string>(userTeam ? userTeam.roster.map((p) => p.name) : []);
    league.upcomingFreshmanClass = generateFreshmanClass(
      userTeam?.teamPrestige ?? 65,
      userTeam?.location ?? 2,
      usedNames
    );
  }
  return league.upcomingFreshmanClass;
}

export function replaceUpcomingFreshmanClass(league: League, recruits: Recruit[]): number {
  const normalized: Recruit[] = recruits.map((r) => {
    const p = r.player;
    p.id = p.id || nextId('pl');
    p.year = 1;
    p.isTransfer = false;
    p.isGradTransfer = false;
    p.isRedshirt = false;
    p.wasRedshirt = false;
    p.isMedicalRS = false;
    p.ratOvr = computePlayerOverall(p.position, p.attr1, p.attr2, p.attr3, p.attr4);
    p.ratOvrStart = p.ratOvr;
    const cost = Math.max(20, r.cost || p.cost || 40);
    p.cost = cost;
    return {
      player: p,
      cost,
      isTransfer: false,
      isGradTransfer: false,
    };
  });

  normalized.sort((a, b) => b.player.ratOvr - a.player.ratOvr);
  league.upcomingFreshmanClass = normalized;

  if (league.phase === 'RECRUITING') {
    const keepSignedOrTransfers = (league.recruitingPool || []).filter(
      (r) => Boolean(r.signedBy) || r.isTransfer
    );
    const takenIds = new Set(keepSignedOrTransfers.map((r) => r.player.id));
    const freshToAdd = normalized.filter((r) => !takenIds.has(r.player.id));
    league.recruitingPool = [...keepSignedOrTransfers, ...freshToAdd].sort(
      (a, b) => b.player.ratOvr - a.player.ratOvr
    );
  }

  return normalized.length;
}

export function acceptCoachingOffer(league: League, newTeamAbbr: string): void {
  const oldTeam = league.teams[league.userTeamAbbr];
  const newTeam = league.teams[newTeamAbbr];
  if (!newTeam) return;

  const userCoach = oldTeam.coach;
  oldTeam.userControlled = false;
  oldTeam.coach = promoteAssistantToHeadCoach(league, oldTeam);

  newTeam.userControlled = true;
  userCoach.teamAbbr = newTeam.abbr;
  userCoach.contractYear = 0;
  userCoach.contractLength = 6;
  userCoach.baselinePrestige = newTeam.teamPrestige;
  newTeam.coach = userCoach;
  Object.values(newTeam.coachingStaff || {}).forEach((assistant) => {
    if (assistant) assistant.mentorCoachName = userCoach.name;
  });

  league.userTeamAbbr = newTeam.abbr;
  league.wasFired = false;
  league.coachingStaffOffers = [];


  const needBonus = Math.max(0, (50 - newTeam.roster.length) * 28);
  const staffRecruiting = Object.values(newTeam.coachingStaff || {}).filter(Boolean).reduce((sum, coach) => sum + (coach?.recruiting || 70), 0) / Math.max(1, Object.values(newTeam.coachingStaff || {}).filter(Boolean).length);
  const coachBonus = Math.round(newTeam.coach.ratTalent * 3.5 + (staffRecruiting - 70) * 0.35);
  league.recruitingBudget = newTeam.teamPrestige * 15 + needBonus + coachBonus;
  const fresh = ensureUpcomingFreshmanClass(league);
  league.recruitingPool = [...fresh].sort((a, b) => b.player.ratOvr - a.player.ratOvr);
  league.phase = 'RECRUITING';
}

export function signRecruit(league: League, playerId: string): { ok: boolean; message: string } {
  const userTeam = league.teams[league.userTeamAbbr];
  if (userTeam.roster.length >= 70) {
    return { ok: false, message: 'Roster is full (max 70 players).' };
  }
  const idx = league.recruitingPool.findIndex((r) => r.player.id === playerId && !r.signedBy);
  if (idx === -1) return { ok: false, message: 'Recruit is no longer available.' };
  const rec = league.recruitingPool[idx];
  if (league.recruitingBudget < rec.cost) {
    return { ok: false, message: `Insufficient recruiting budget (need $${rec.cost}).` };
  }

  league.recruitingBudget -= rec.cost;
  rec.signedBy = userTeam.abbr;
  rec.player.isTransfer = false;
  userTeam.roster.push(rec.player);
  league.recruitedPlayers.push(rec.player);
  sortRosterByPosAndOvr(userTeam.roster);
  updateTeamTalentRatings(userTeam);
  return { ok: true, message: `Signed ${rec.player.position} ${rec.player.name} (${rec.player.ratOvr} Ovr) for $${rec.cost}!` };
}

export function autoRecruitRemaining(league: League): number {
  const userTeam = league.teams[league.userTeamAbbr];
  let signedCount = 0;

  // First fill positional minimums
  for (const pos of POSITION_LIST) {
    const minNeed = POSITION_MIN_COUNTS[pos];
    while (userTeam.roster.filter((p) => p.position === pos).length < minNeed && userTeam.roster.length < 70) {
      const avail = league.recruitingPool
        .filter((r) => !r.signedBy && r.player.position === pos && r.cost <= league.recruitingBudget)
        .sort((a, b) => b.player.ratOvr - a.player.ratOvr);
      if (avail.length === 0) break;
      const res = signRecruit(league, avail[0].player.id);
      if (res.ok) signedCount++;
      else break;
    }
  }

  // Spend remaining budget on best available
  const bestAvail = league.recruitingPool
    .filter((r) => !r.signedBy && r.cost <= league.recruitingBudget)
    .sort((a, b) => b.player.ratOvr - a.player.ratOvr);
  for (const r of bestAvail) {
    if (userTeam.roster.length >= 68 || league.recruitingBudget < r.cost) break;
    const res = signRecruit(league, r.player.id);
    if (res.ok) signedCount++;
  }
  return signedCount;
}

export function finishRecruitingAndStartSeason(league: League): void {
  // Fill CPU teams and user walk-ons to meet positional minimums
  for (const t of Object.values(league.teams)) {
    const stars = Math.max(1, Math.round(t.teamPrestige / 16));
    for (const pos of POSITION_LIST) {
      const minNeed = POSITION_MIN_COUNTS[pos];
      while (t.roster.filter((p) => p.position === pos).length < minNeed) {
        const isWalkOn = t.userControlled;
        const recruit = createPlayer(pos, 1, stars, t.teamPrestige, t.location, undefined, { isWalkOn });
        t.roster.push(recruit);
        if (t.userControlled) {
          league.recruitedPlayers.push(recruit);
        }
      }
    }
    sortRosterByPosAndOvr(t.roster);
    updateTeamTalentRatings(t);
  }

  // Advance year & setup new schedule
  league.year += 1;
  league.currentWeek = 0;
  league.phase = 'PRESEASON';
  league.seasonAwards = null;
  league.coachingOffers = [];
  const activeUserTeam = league.teams[league.userTeamAbbr];
  league.upcomingFreshmanClass = generateFreshmanClass(
    activeUserTeam?.teamPrestige ?? 65,
    activeUserTeam?.location ?? 2,
    new Set(activeUserTeam ? activeUserTeam.roster.map((p) => p.name) : [])
  );
  league.newsStories = {
    0: [
      `${league.year} Preseason Opens!>Welcome to the ${league.year} College Football season. Review your incoming class, set your depth chart & playbooks, and kick off Week 1!`,
    ],
  };
  league.weeklyScores = {};

  setupSeasonSchedule(league);
  setTeamRanks(league);
  setPreseasonProjections(league);
}

export function applyUniversalProRel(league: League): void {
  const sorted = [...Object.values(league.teams)].sort((a, b) => b.teamPrestige - a.teamPrestige);
  const nonIndyConfs = league.conferences.filter((c) => c.confName !== 'Independent');
  nonIndyConfs.forEach((c) => (c.confTeams = []));

  let idx = 0;
  for (const conf of nonIndyConfs) {
    for (let i = 0; i < 12 && idx < sorted.length; i++, idx++) {
      const tm = sorted[idx];
      tm.conference = conf.confName;
      tm.division = i < 6 ? conf.divisions[0] : conf.divisions[1];
      conf.confTeams.push(tm.abbr);
    }
  }
  const indy = league.conferences.find((c) => c.confName === 'Independent');
  if (indy) {
    indy.confTeams = [];
    for (; idx < sorted.length; idx++) {
      sorted[idx].conference = 'Independent';
      sorted[idx].division = 'Indy';
      indy.confTeams.push(sorted[idx].abbr);
    }
  }
  league.enableUnivProRel = true;
  setupSeasonSchedule(league);
  setTeamRanks(league);
  setPreseasonProjections(league);
}
