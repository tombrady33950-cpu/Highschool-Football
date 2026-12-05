export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'K' | 'DL' | 'LB' | 'CB' | 'S';

export type CoachingRole = 'OC' | 'DC' | 'QB' | 'RB' | 'WR' | 'OL' | 'DL' | 'LB' | 'DB';

export interface AssistantCoach {
  id: string;
  name: string;
  role: CoachingRole;
  teamAbbr: string | null;
  age: number;
  overall: number;
  offense: number;
  defense: number;
  development: number;
  recruiting: number;
  potential: number;
  experience: number;
  yearsAtSchool: number;
  contractYear: number;
  contractLength: number;
  loyalty: number;
  mentorCoachName: string;
  coachingTreeRoot: string;
  previousTeams: string[];
  headCoachWins: number;
  headCoachLosses: number;
}

export interface CoachingStaffOffer {
  id: string;
  coachId: string;
  coachName: string;
  role: CoachingRole;
  fromTeamAbbr: string;
  fromTeamName: string;
  targetTeamAbbr: string;
  targetTeamName: string;
  overall: number;
  contractLength: number;
}

export interface CoachingTreeEntry {
  id: string;
  coachId: string;
  coachName: string;
  formerRole: CoachingRole;
  formerTeamAbbr: string;
  formerTeamName: string;
  headCoachTeamAbbr: string;
  headCoachTeamName: string;
  mentorCoachName: string;
  coachingTreeRoot: string;
  year: number;
  headCoachWins: number;
  headCoachLosses: number;
}

export type GameMode = 'CAREER_NORMAL' | 'CAREER_CHALLENGE' | 'DYNASTY';

export type PrestigeMode = 'DEFAULT' | 'RANDOM' | 'EQUALIZE';

export interface PlaybookOffenseSpec {
  id: number;
  name: string;
  description: string;
  runPref: number;
  runProtection: number;
  runPotential: number;
  runUsage: number;
  passPref: number;
  passProtection: number;
  passPotential: number;
  passUsage: number;
}

export interface PlaybookDefenseSpec {
  id: number;
  name: string;
  description: string;
  runPref: number;
  runStop: number;
  runCoverage: number;
  runSpy: number;
  passPref: number;
  passRush: number;
  passCoverage: number;
  passSpy: number;
}

export interface Injury {
  duration: number;
  description: string;
  isMedicalRS: boolean;
}

export interface PlayerStats {
  gamesStarted: number;
  gamesPlayed: number;
  wins: number;
  passAtt: number;
  passComp: number;
  passYards: number;
  passTD: number;
  passInt: number;
  sacked: number;
  rushAtt: number;
  rushYards: number;
  rushTD: number;
  fumbles: number;
  receptions: number;
  targets: number;
  recYards: number;
  recTD: number;
  drops: number;
  tackles: number;
  sacks: number;
  interceptions: number;
  defended: number;
  fumblesRec: number;
  fgAtt: number;
  fgMade: number;
  xpAtt: number;
  xpMade: number;
  kickRets: number;
  kickRetYards: number;
  kickRetTDs: number;
  puntRets: number;
  puntRetYards: number;
  puntRetTDs: number;
}

export interface Player {
  id: string;
  name: string;
  position: Position;
  year: number; // 1=Fr, 2=So, 3=Jr, 4=Sr, 5=Graduated
  ratOvr: number;
  ratOvrStart: number;
  ratPot: number;
  ratFootIQ: number;
  ratDur: number;
  ratImprovement: number;
  homeState: number; // 0..49
  personality: number;
  height: number; // inches
  weight: number; // lbs
  recruitRating: number; // 0=walk-on, 1..5 stars
  cost: number;
  isRedshirt: boolean;
  wasRedshirt: boolean;
  isMedicalRS: boolean;
  isTransfer: boolean;
  isGradTransfer: boolean;
  isWalkOn: boolean;
  isInjured: boolean;
  injury: Injury | null;
  isSuspended: boolean;
  weeksSuspended: number;
  troubledTimes: number;

  // Position-specific attributes (1..99)
  attr1: number; // QB:PassPow, RB:RushPow, WR/TE:Catch, OL:Strength, K:KickPow, DL:Strength, LB:Coverage, CB:Coverage, S:Coverage
  attr2: number; // QB:PassAcc, RB:Speed, WR/TE:Speed, OL:RunBlock, K:KickAcc, DL:RunStop, LB:RunStop, CB:Speed, S:Speed
  attr3: number; // QB:Evasion, RB:Evasion, WR:Evasion / TE:RunBlock, OL:PassBlock, K:Clumsiness, DL:PassRush, LB:Tackling, CB:Tackling, S:Tackling
  attr4: number; // QB:Speed, RB:Catch, WR:Jumping / TE:Awareness, OL:Awareness, K:Pressure, DL:Tackling, LB:Speed, CB:Jumping, S:RunStop

  // Awards
  wonHeisman: boolean;
  wonAllAmerican: boolean;
  wonAllConference: boolean;
  wonTopFreshman: boolean;
  wonAllFreshman: boolean;
  careerHeismans: number;
  careerAllAmerican: number;
  careerAllConference: number;
  careerTopFreshman: number;
  careerAllFreshman: number;

  seasonStats: PlayerStats;
  careerStats: PlayerStats;
}

export interface HeadCoach {
  id: string;
  name: string;
  teamAbbr: string | null;
  age: number;
  year: number;
  contractYear: number;
  contractLength: number;
  ratOvr: number;
  ratPot: number;
  ratOff: number;
  ratDef: number;
  ratTalent: number;
  ratDiscipline: number;
  ratImprovement: number;
  offStrat: number;
  defStrat: number;
  baselinePrestige: number;
  cumulativePrestige: number;
  teamWins: number;
  teamLosses: number;
  wins: number;
  losses: number;
  bowlwins: number;
  bowllosses: number;
  confchamp: number;
  natchamp: number;
  allamericans: number;
  allconference: number;
  confAward: number;
  awards: number;
  wonConfHC: boolean;
  wonTopHC: boolean;
  retired: boolean;
  history: string[];
  hiredFromRole?: CoachingRole;
  mentorCoachName?: string;
  coachingTreeRoot?: string;
}

export interface GamePlayerStatLine {
  playerId: string;
  name: string;
  position: Position;
  passComp?: number;
  passAtt?: number;
  passYards?: number;
  passTD?: number;
  passInt?: number;
  rushAtt?: number;
  rushYards?: number;
  rushTD?: number;
  receptions?: number;
  recYards?: number;
  recTD?: number;
  tackles?: number;
  sacks?: number;
  interceptions?: number;
  fgMade?: number;
  fgAtt?: number;
}

export interface Game {
  id: string;
  homeAbbr: string;
  awayAbbr: string;
  gameName: string; // 'Conference', 'Division', 'OOC', 'Rivalry', 'BYE WEEK', 'CCG', Bowl name, 'Semi-Final', 'National Championship'
  week: number;
  hasPlayed: boolean;
  homeScore: number;
  awayScore: number;
  homeQScore: number[];
  awayQScore: number[];
  numOT: number;
  homeYards: number;
  awayYards: number;
  homePassYards: number;
  awayPassYards: number;
  homeRushYards: number;
  awayRushYards: number;
  homeTOs: number;
  awayTOs: number;
  homePollRankAtGame: number;
  awayPollRankAtGame: number;
  gameEventLog: string;
  homeBox: GamePlayerStatLine[];
  awayBox: GamePlayerStatLine[];
}

export interface RecordEntry {
  number: number;
  holder: string; // e.g. "BAMA QB John Doe"
  teamAbbr: string;
  year: number;
}

export interface Team {
  name: string;
  abbr: string;
  conference: string;
  division: string;
  location: number; // region 0..4
  rivalAbbr: string;
  userControlled: boolean;
  showPopups: boolean;
  penalized: boolean;
  bowlBan: boolean;
  recentPenalty: boolean;

  playbookOffNum: number;
  playbookDefNum: number;

  teamBudget: number;
  teamRecruitBudget: number;
  teamDisciplineScore: number;
  teamFacilities: number;
  teamStadium: number;

  wins: number;
  losses: number;
  confWins: number;
  confLosses: number;
  divWins: number;
  divLosses: number;
  totalWins: number;
  totalLosses: number;
  totalCCs: number;
  totalNCs: number;
  totalCCLosses: number;
  totalNCLosses: number;
  totalBowls: number;
  totalBowlLosses: number;

  winStreakCount: number;
  winStreakStartYear: number;

  teamPoints: number;
  teamOppPoints: number;
  teamYards: number;
  teamOppYards: number;
  teamPassYards: number;
  teamRushYards: number;
  teamOppPassYards: number;
  teamOppRushYards: number;
  teamTODiff: number;

  teamPrestige: number;
  teamPrestigeStart: number;
  projectedPollRank: number;
  projectedWins: number;
  teamChemistry: number;
  teamOffTalent: number;
  teamDefTalent: number;
  teamPollScore: number;
  teamStrengthOfWins: number;
  teamSOS: number;
  disciplinePts: number;

  // Ranks (1..N)
  rankTeamPollScore: number;
  rankTeamPrestige: number;
  rankTeamPrestigeStart: number;
  rankTeamSOS: number;
  rankTeamStrengthOfWins: number;
  rankTeamPoints: number;
  rankTeamOppPoints: number;
  rankTeamYards: number;
  rankTeamOppYards: number;
  rankTeamPassYards: number;
  rankTeamRushYards: number;
  rankTeamOppPassYards: number;
  rankTeamOppRushYards: number;
  rankTeamTODiff: number;
  rankTeamOffTalent: number;
  rankTeamDefTalent: number;
  rankTeamDisciplineScore: number;
  rankTeamBudget: number;
  rankTeamFacilities: number;
  rankTeamChemistry: number;

  confChampion: string;
  semiFinalWL: string;
  natChampWL: string;
  bowlName: string;
  bowlWL: string;

  coach: HeadCoach;
  roster: Player[];
  scheduleIds: string[];
  teamHistory: string[];
  hallOfFame: string[];
  teamRecords: Record<string, RecordEntry | null>;
  coachingStaff: Partial<Record<CoachingRole, AssistantCoach>>;
  lastPrestigeBreakdown?: {
    startPrestige: number;
    newPrestige: number;
    perfPts: number;
    ccPts: number;
    ncwPts: number;
    nflPts: number;
    disPts: number;
    fired: boolean;
    newContract: boolean;
  };
}

export interface Conference {
  confName: string;
  divisions: [string, string];
  confTeams: string[]; // team abbrs
  confPrestige: number;
  confTV: boolean;
  confTVContract: number;
  confTVBonus: number;
  tvName: string;
  ccgGameId: string | null;
}

export interface Recruit {
  player: Player;
  cost: number;
  isTransfer: boolean;
  isGradTransfer: boolean;
  previousTeam?: string;
  signedBy?: string;
}

export interface SeasonAwards {
  heisman: { name: string; pos: Position; teamAbbr: string; stats: string; score: number } | null;
  heismanTop5: { name: string; pos: Position; teamAbbr: string; stats: string; score: number }[];
  defPOTY: { name: string; pos: Position; teamAbbr: string; stats: string; score: number } | null;
  defPOTYTop5: { name: string; pos: Position; teamAbbr: string; stats: string; score: number }[];
  topFreshman: { name: string; pos: Position; teamAbbr: string; stats: string; score: number } | null;
  coachOfYear: { name: string; teamAbbr: string; record: string; score: number } | null;
  allAmericans: { team: 1 | 2; name: string; pos: Position; year: string; teamAbbr: string; ovr: number }[];
  allFreshmen: { name: string; pos: Position; teamAbbr: string; ovr: number }[];
  mockDraft: { round: number; pick: number; nflTeam: string; name: string; pos: Position; year: string; teamAbbr: string; ovr: number }[];
}

export interface CoachingOffer {
  teamAbbr: string;
  teamName: string;
  conference: string;
  prestige: number;
  lastRecord: string;
  contractLength: number;
  offTalent: number;
  defTalent: number;
}

export type LeaguePhase =
  | 'PRESEASON'
  | 'REGULAR_SEASON'
  | 'CONF_CHAMPIONSHIP'
  | 'BOWLS'
  | 'PLAYOFFS_NCG'
  | 'POSTSEASON_SUMMARY'
  | 'COACH_CAROUSEL'
  | 'RECRUITING';

export interface League {
  version: string;
  year: number;
  currentWeek: number; // 0 = preseason, 1..12 = reg season, 13 = CCG, 14 = Bowls/Semis, 15 = NCG
  phase: LeaguePhase;
  gameMode: GameMode;

  userTeamAbbr: string;
  conferences: Conference[];
  teams: Record<string, Team>;
  teamOrder: string[]; // sorted by poll rank
  games: Record<string, Game>;
  bowlNames: string[];

  newsStories: Record<number, string[]>; // week -> ["Title>Body"]
  weeklyScores: Record<number, string[]>; // week -> ["AWAY score @ HOME score (GameName)"]
  pollHistory: { year: number; top25: string[] }[];
  leagueHistory: string[]; // "Year, NC Winner, RunnerUp, Heisman, COTY"
  leagueHoF: string[];
  leagueRecords: Record<string, RecordEntry | null>;
  coachDatabase: HeadCoach[];
  coachFreeAgents: HeadCoach[];
  coachingStaffFreeAgents: AssistantCoach[];
  coachingStaffOffers: CoachingStaffOffer[];
  coachingTree: CoachingTreeEntry[];
  coachingStaffNews: string[];

  longestWinStreak: { teamAbbr: string; count: number; year: number };
  seasonAwards: SeasonAwards | null;

  // Recruiting pool for user
  upcomingFreshmanClass?: Recruit[];
  recruitingPool: Recruit[];
  recruitingBudget: number;
  recruitedPlayers: Player[];
  graduatingSummary: string[];
  transferSummary: string[];

  // Coaching carousel offers
  coachingOffers: CoachingOffer[];
  wasFired: boolean;

  // Game Options
  showPopups: boolean;
  showInjuryReport: boolean;
  fullGameLog: boolean;
  showPotential: boolean;
  confRealignment: boolean;
  enableProRel: boolean;
  enableUnivProRel: boolean;
  enableTV: boolean;
  neverRetire: boolean;
  expPlayoffs: boolean;
}

export interface SaveSlotMeta {
  slot: number;
  empty: boolean;
  label: string;
  year?: number;
  teamName?: string;
  record?: string;
  coachName?: string;
  gameMode?: GameMode;
  savedAt?: string;
  sizeKB?: number;
  storageBackend?: 'localStorage' | 'indexedDB' | 'both';
}
