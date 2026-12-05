import React, { useMemo, useState } from 'react';
import { Award, ChevronDown, ClipboardList, Menu, Play, Save, Shield, Trophy, Users } from 'lucide-react';
import { DEFENSE_PLAYBOOKS, OFFENSE_PLAYBOOKS } from '../engine/data';
import { updateTeamTalentRatings } from '../engine/gameSim';
import {
  acceptCoachingOffer,
  advanceWeek,
  enterOffseasonAndRecruiting,
  getSortedConferenceTeams,
} from '../engine/leagueSim';
import {
  getCoachStatusLabel,
  getPlayerStatSummary,
  getYearStr,
  POSITION_LIST,
  sortRosterByPosAndOvr,
} from '../engine/players';
import { Game, League, Player, Position, Team } from '../engine/types';
import { GameModal } from './GameModal';
import { CoachingStaffModal } from './CoachingStaffModal';
import {
  DepthChartModal,
  MenuDialogModal,
  MenuDialogType,
  PlaybookModal,
  PlayerModal,
} from './LeagueModals';

type MainTab = 'NEWS' | 'STATS' | 'ROSTER' | 'SCHEDULE' | 'SCORES' | 'STANDINGS' | 'RANKINGS';

interface MainDashboardProps {
  league: League;
  darkTheme: boolean;
  onUpdate: () => void;
  onReturnHome: () => void;
}

export const MainDashboard: React.FC<MainDashboardProps> = ({
  league,
  darkTheme,
  onUpdate,
  onReturnHome,
}) => {
  const userTeam = league.teams[league.userTeamAbbr];
  const [inspectAbbr, setInspectAbbr] = useState<string>(userTeam.abbr);
  const [activeTab, setActiveTab] = useState<MainTab>('SCHEDULE');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuDialog, setMenuDialog] = useState<MenuDialogType>(null);
  const [showDepthChart, setShowDepthChart] = useState(false);
  const [showPlaybook, setShowPlaybook] = useState(false);
  const [showCoachingStaff, setShowCoachingStaff] = useState(false);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [popupGame, setPopupGame] = useState<Game | null>(null);
  const [scoresWeek, setScoresWeek] = useState<number>(Math.max(1, league.currentWeek));
  const [rankingsMode, setRankingsMode] = useState<'POLL' | 'PRESTIGE' | 'PPG' | 'OPPG' | 'YPG' | 'PASS_LEAD' | 'RUSH_LEAD' | 'REC_LEAD' | 'DEF_LEAD'>('POLL');
  const [collapsedPos, setCollapsedPos] = useState<Record<string, boolean>>({});

  const inspectTeam: Team = league.teams[inspectAbbr] || userTeam;
  const inspectConf = league.conferences.find((c) => c.confName === inspectTeam.conference) || league.conferences[0];

  const handlePlayWeek = () => {
    if (league.phase === 'POSTSEASON_SUMMARY') {
      enterOffseasonAndRecruiting(league);
      onUpdate();
      return;
    }
    const { userGamePlayed } = advanceWeek(league);
    if (userGamePlayed) {
      setScoresWeek(userGamePlayed.week);
      if (league.showPopups) {
        setPopupGame(userGamePlayed);
      }
    } else if (league.currentWeek >= 1) {
      setScoresWeek(Math.max(1, league.currentWeek - 1));
    }
    onUpdate();
  };

  const primaryButtonLabel = (() => {
    if (league.phase === 'PRESEASON') return 'START SEASON (PLAY WEEK 1)';
    if (league.phase === 'REGULAR_SEASON') return `PLAY WEEK ${league.currentWeek}`;
    if (league.phase === 'CONF_CHAMPIONSHIP') return 'PLAY CONF CHAMPIONSHIPS';
    if (league.phase === 'BOWLS') return 'PLAY BOWLS & CFP SEMIS';
    if (league.phase === 'PLAYOFFS_NCG') return 'PLAY NATIONAL CHAMPIONSHIP';
    if (league.phase === 'POSTSEASON_SUMMARY') return 'ADVANCE TO OFFSEASON & RECRUITING';
    return 'ADVANCE';
  })();

  const sortedTeamsForRankings = useMemo(() => {
    const all = Object.values(league.teams);
    if (rankingsMode === 'POLL') return league.teamOrder.map((a) => league.teams[a]);
    if (rankingsMode === 'PRESTIGE') return [...all].sort((a, b) => b.teamPrestige - a.teamPrestige);
    if (rankingsMode === 'PPG') return [...all].sort((a, b) => a.rankTeamPoints - b.rankTeamPoints);
    if (rankingsMode === 'OPPG') return [...all].sort((a, b) => a.rankTeamOppPoints - b.rankTeamOppPoints);
    return [...all].sort((a, b) => a.rankTeamYards - b.rankTeamYards);
  }, [league, rankingsMode, league.currentWeek, league.year]);

  const playerLeaders = useMemo(() => {
    const all = Object.values(league.teams).flatMap((t) =>
      t.roster.map((p) => ({ player: p, team: t }))
    );
    if (rankingsMode === 'PASS_LEAD') {
      return all
        .filter((x) => x.player.position === 'QB')
        .sort((a, b) => b.player.seasonStats.passYards - a.player.seasonStats.passYards)
        .slice(0, 30);
    }
    if (rankingsMode === 'RUSH_LEAD') {
      return all
        .filter((x) => x.player.position === 'RB' || x.player.position === 'QB')
        .sort((a, b) => b.player.seasonStats.rushYards - a.player.seasonStats.rushYards)
        .slice(0, 30);
    }
    if (rankingsMode === 'REC_LEAD') {
      return all
        .filter((x) => x.player.position === 'WR' || x.player.position === 'TE')
        .sort((a, b) => b.player.seasonStats.recYards - a.player.seasonStats.recYards)
        .slice(0, 30);
    }
    return all
      .filter((x) => ['DL', 'LB', 'CB', 'S'].includes(x.player.position))
      .sort((a, b) => b.player.seasonStats.tackles - a.player.seasonStats.tackles)
      .slice(0, 30);
  }, [league, rankingsMode, league.currentWeek, league.year]);

  // Coaching Carousel View
  if (league.phase === 'COACH_CAROUSEL') {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 ${darkTheme ? 'bg-[#212121] text-white' : 'bg-gray-100 text-gray-900'}`}>
        <div className={`w-full max-w-2xl rounded-lg border p-6 ${darkTheme ? 'bg-[#2b2b2b] border-[#444]' : 'bg-white border-gray-300 shadow'}`}>
          <h1 className="text-xl font-bold text-[#f14e4e] mb-1">
            {league.wasFired ? 'You Were Terminated' : 'Coaching Carousel Offers'}
          </h1>
          <p className="text-xs opacity-80 mb-4">
            {league.wasFired
              ? 'After falling short of expectations, your university has moved on. Select your next head coaching opportunity below:'
              : 'Your contract has expired. Pick your next head coaching destination:'}
          </p>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {league.coachingOffers.map((offer) => (
              <div
                key={offer.teamAbbr}
                className="p-3 rounded border border-white/15 bg-black/20 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-[#bcdff0]">
                    {offer.teamName} ({offer.conference})
                  </div>
                  <div className="text-xs opacity-75">
                    Prestige: {offer.prestige} • Last Season: {offer.lastRecord} • Off/Def Talent: {offer.offTalent}/{offer.defTalent}
                  </div>
                </div>
                <button
                  onClick={() => {
                    acceptCoachingOffer(league, offer.teamAbbr);
                    setInspectAbbr(offer.teamAbbr);
                    onUpdate();
                  }}
                  className="px-3.5 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white cursor-pointer"
                >
                  Accept ({offer.contractLength} yr)
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const bgClass = darkTheme ? 'bg-[#212121] text-white' : 'bg-[#f2f4f7] text-gray-900';
  const cardClass = darkTheme ? 'bg-[#2b2b2b] border-[#3d3d3d]' : 'bg-white border-gray-300 shadow-sm';
  const selectClass = darkTheme ? 'bg-[#2d2d2d] border-[#555] text-white' : 'bg-white border-gray-300 text-gray-900';

  const gp = Math.max(1, inspectTeam.wins + inspectTeam.losses);

  return (
    <div className={`min-h-screen flex flex-col ${bgClass}`}>
      {/* Top Action Bar */}
      <header className="bg-[#262222] text-white px-3 py-2.5 border-b border-[#3d3d3d] flex items-center justify-between relative">
        <div className="flex items-center gap-2.5">
          <img src="/assets/football_icon.png" alt="" className="w-6 h-6 object-contain" />
          <div>
            <div className="font-bold text-sm leading-tight">
              {league.year} | {userTeam.name} ({userTeam.wins}-{userTeam.losses})
            </div>
            <div className="text-[11px] text-[#bcdff0] opacity-85">
              {league.phase === 'PRESEASON'
                ? 'Preseason'
                : league.currentWeek <= 12
                  ? `Week ${league.currentWeek} of 12`
                  : league.currentWeek === 13
                    ? 'Conference Championships'
                    : league.currentWeek === 14
                      ? 'Bowl Season & CFP Semis'
                      : 'National Championship'}
              {' • '}HC {userTeam.coach.name} ({getCoachStatusLabel(userTeam.coach, userTeam.teamPrestige)})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMenuDialog('SAVE')}
            className="px-2.5 py-1.5 rounded text-xs font-semibold bg-[#607d8b] hover:bg-[#546e7a] text-white flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="px-2.5 py-1.5 rounded text-xs font-semibold bg-[#383838] hover:bg-[#4a4a4a] text-white flex items-center gap-1 cursor-pointer"
          >
            <Menu className="w-4 h-4" /> Menu
          </button>
        </div>

        {menuOpen && (
          <div
            className={`absolute right-3 top-12 z-40 w-56 rounded-lg border shadow-xl py-1 text-xs ${
              darkTheme ? 'bg-[#2b2b2b] border-[#444] text-white' : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            {[
              ['SETTINGS', 'Settings / Editor / Import'],
              ['AWARDS', 'Post-Season Awards & Draft'],
              ['POSTSEASON_WATCH', 'Bowl & CCG Watch'],
              ['INCOMING_CLASS', 'Upcoming Freshman Class'],
              ['TEAM_HISTORY', 'Team History'],
              ['TEAM_RECORDS', 'Team Records'],
              ['LEAGUE_HISTORY', 'League History'],
              ['LEAGUE_RECORDS', 'League Records'],
              ['POLL_HISTORY', 'AP Poll History'],
              ['COACH_STAFF', 'Coaching Staff'],
              ['COACH_DB', 'Coach Database'],
              ['HOF', 'Hall of Fame'],
              ['SAVE', 'Save League'],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  setMenuOpen(false);
                  if (key === 'COACH_STAFF') setShowCoachingStaff(true);
                  else setMenuDialog(key as MenuDialogType);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#5994DE] hover:text-white cursor-pointer"
              >
                {label}
              </button>
            ))}
            <div className="border-t border-white/10 my-1" />
            <button
              onClick={() => {
                setMenuOpen(false);
                onReturnHome();
              }}
              className="w-full text-left px-3.5 py-2 text-[#f14e4e] hover:bg-[#f14e4e]/15 font-bold cursor-pointer"
            >
              Return to Main Menu
            </button>
          </div>
        )}
      </header>

      {/* Conference & Team Inspector Bar */}
      <div className="px-3 py-2 border-b border-white/10 flex flex-wrap items-center gap-2 bg-black/15">
        <select
          value={inspectConf.confName}
          onChange={(e) => {
            const c = league.conferences.find((x) => x.confName === e.target.value);
            if (c && c.confTeams[0]) setInspectAbbr(c.confTeams[0]);
          }}
          className={`flex-1 min-w-[130px] text-xs rounded border px-2 py-1.5 ${selectClass}`}
        >
          {league.conferences.map((c) => (
            <option key={c.confName} value={c.confName}>
              {c.confName} (Pres {c.confPrestige})
            </option>
          ))}
        </select>

        <select
          value={inspectTeam.abbr}
          onChange={(e) => setInspectAbbr(e.target.value)}
          className={`flex-1 min-w-[160px] text-xs rounded border px-2 py-1.5 ${selectClass}`}
        >
          {inspectConf.confTeams.map((abbr) => {
            const tm = league.teams[abbr];
            return (
              <option key={abbr} value={abbr}>
                #{tm.rankTeamPollScore} {tm.name} ({tm.wins}-{tm.losses})
              </option>
            );
          })}
        </select>

        <button
          onClick={() => setInspectAbbr(userTeam.abbr)}
          className="px-3 py-1.5 rounded text-xs font-bold bg-[#1d2c58] text-[#bcdff0] border border-[#5994DE]/50 hover:bg-[#5994DE] hover:text-white cursor-pointer"
        >
          My Team
        </button>
      </div>

      {/* Team Banner */}
      <div className="px-4 py-2.5 text-center border-b border-white/10">
        <h2 className="text-lg sm:text-xl font-bold text-[#5994DE]">
          #{inspectTeam.rankTeamPollScore} {inspectTeam.name} ({inspectTeam.wins}-{inspectTeam.losses})
        </h2>
        <div className="text-[11px] opacity-75 flex flex-wrap justify-center gap-x-3 gap-y-0.5 mt-0.5">
          <span>{inspectTeam.conference} ({inspectTeam.confWins}-{inspectTeam.confLosses})</span>
          <span>Prestige: <strong>{inspectTeam.teamPrestige}</strong></span>
          <span>Off: <strong>{inspectTeam.teamOffTalent}</strong> / Def: <strong>{inspectTeam.teamDefTalent}</strong></span>
          <span>Off: {OFFENSE_PLAYBOOKS[inspectTeam.playbookOffNum]?.name}</span>
          <span>Def: {DEFENSE_PLAYBOOKS[inspectTeam.playbookDefNum]?.name}</span>
        </div>
      </div>

      {/* 7 Navigation Tabs */}
      <nav className="grid grid-cols-7 gap-1 px-2 py-1.5 border-b border-white/10 bg-black/20">
        {([
          ['NEWS', 'News'],
          ['STATS', 'Stats'],
          ['ROSTER', 'Roster'],
          ['SCHEDULE', 'Schedule'],
          ['SCORES', 'Scores'],
          ['STANDINGS', 'Standings'],
          ['RANKINGS', 'Rankings'],
        ] as [MainTab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`py-2 px-1 rounded text-[11px] font-bold uppercase tracking-tight transition cursor-pointer ${
              activeTab === id
                ? 'bg-[#5994DE] text-white shadow'
                : darkTheme
                  ? 'bg-[#303030] hover:bg-[#3d3d3d] text-gray-200'
                  : 'bg-white hover:bg-gray-100 text-gray-800 border border-gray-300'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-3 max-w-5xl w-full mx-auto">
        {activeTab === 'NEWS' && (
          <div className="space-y-2.5">
            {league.coachingStaffNews.length > 0 && (
              <div className={`rounded-lg border p-3 ${cardClass}`}>
                <div className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">Coaching Staff News</div>
                <div className="space-y-1.5">
                  {league.coachingStaffNews.slice(0, 6).map((line, i) => (
                    <div key={`${i}-${line}`} className="p-2 rounded bg-black/15 border border-white/5 text-xs">{line}</div>
                  ))}
                </div>
              </div>
            )}
            {Object.keys(league.newsStories)
              .map(Number)
              .sort((a, b) => b - a)
              .map((wk) => (
                <div key={wk} className={`rounded-lg border p-3 ${cardClass}`}>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
                    {wk === 0 ? 'Preseason' : `Week ${wk}`}
                  </div>
                  <div className="space-y-2">
                    {league.newsStories[wk].map((story, idx) => {
                      const [title, body] = story.split('>');
                      return (
                        <div key={idx} className="p-2 rounded bg-black/15 border border-white/5 text-xs">
                          <div className="font-bold text-[#00ffcc]">{title}</div>
                          <div className="opacity-85 mt-0.5">{body}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        )}

        {activeTab === 'STATS' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`rounded-lg border p-3 ${cardClass}`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
                Team Statistics & National Ranks
              </h3>
              <div className="divide-y divide-white/10 text-xs">
                {[
                  ['Poll Score', `${inspectTeam.teamPollScore}`, `#${inspectTeam.rankTeamPollScore}`],
                  ['Prestige', `${inspectTeam.teamPrestige}`, `#${inspectTeam.rankTeamPrestige}`],
                  ['Points / Game', (inspectTeam.teamPoints / gp).toFixed(1), `#${inspectTeam.rankTeamPoints}`],
                  ['Opp Points / Game', (inspectTeam.teamOppPoints / gp).toFixed(1), `#${inspectTeam.rankTeamOppPoints}`],
                  ['Total Yards / Game', (inspectTeam.teamYards / gp).toFixed(1), `#${inspectTeam.rankTeamYards}`],
                  ['Opp Yards / Game', (inspectTeam.teamOppYards / gp).toFixed(1), `#${inspectTeam.rankTeamOppYards}`],
                  ['Pass Yards / Game', (inspectTeam.teamPassYards / gp).toFixed(1), `#${inspectTeam.rankTeamPassYards}`],
                  ['Rush Yards / Game', (inspectTeam.teamRushYards / gp).toFixed(1), `#${inspectTeam.rankTeamRushYards}`],
                  ['Turnover Diff', `${inspectTeam.teamTODiff > 0 ? '+' : ''}${inspectTeam.teamTODiff}`, `#${inspectTeam.rankTeamTODiff}`],
                  ['Strength of Schedule', `${inspectTeam.teamSOS}`, `#${inspectTeam.rankTeamSOS}`],
                  ['Offense / Defense Talent', `${inspectTeam.teamOffTalent} / ${inspectTeam.teamDefTalent}`, `#${inspectTeam.rankTeamOffTalent} / #${inspectTeam.rankTeamDefTalent}`],
                  ['Chemistry / Discipline', `${inspectTeam.teamChemistry} / ${inspectTeam.teamDisciplineScore}%`, `#${inspectTeam.rankTeamChemistry}`],
                ].map(([lbl, val, rnk]) => (
                  <div key={lbl} className="py-1.5 flex justify-between">
                    <span className="opacity-80">{lbl}</span>
                    <span>
                      <strong>{val}</strong> <span className="text-[#bcdff0] ml-1">({rnk})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-lg border p-3 ${cardClass}`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
                Team Stat Leaders
              </h3>
              <div className="space-y-2 text-xs">
                {(['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'CB', 'S', 'K'] as Position[]).map((pos) => {
                  const leader = inspectTeam.roster
                    .filter((p) => p.position === pos)
                    .sort((a, b) => b.seasonStats.gamesStarted - a.seasonStats.gamesStarted || b.ratOvr - a.ratOvr)[0];
                  if (!leader) return null;
                  return (
                    <button
                      key={pos}
                      onClick={() => setSelectedPlayer(leader)}
                      className="w-full text-left p-2 rounded bg-black/15 hover:bg-black/25 flex justify-between items-center cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-[#5994DE] mr-1.5">{pos}</span>
                        <span className="font-semibold">{leader.name}</span>{' '}
                        <span className="opacity-65">[{getYearStr(leader.year)}]</span>
                      </div>
                      <span className="text-[11px] opacity-85">{getPlayerStatSummary(leader)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ROSTER' && (
          <div className="space-y-2.5">
            {/* Coach Card */}
            <div className={`rounded-lg border p-3 flex flex-wrap justify-between items-center gap-2 text-xs ${cardClass}`}>
              <div>
                <div className="font-bold text-sm text-[#bcdff0]">Head Coach {inspectTeam.coach.name}</div>
                <div className="opacity-80">
                  Age {inspectTeam.coach.age} • Ovr {inspectTeam.coach.ratOvr} (Off {inspectTeam.coach.ratOff} / Def{' '}
                  {inspectTeam.coach.ratDef} / Tal {inspectTeam.coach.ratTalent} / Dis {inspectTeam.coach.ratDiscipline})
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">
                  Career: {inspectTeam.coach.wins + inspectTeam.coach.teamWins}-{inspectTeam.coach.losses + inspectTeam.coach.teamLosses}
                </div>
                <div className="opacity-75">
                  Status: {getCoachStatusLabel(inspectTeam.coach, inspectTeam.teamPrestige)} • Contract Yr{' '}
                  {inspectTeam.coach.contractYear + 1}/{inspectTeam.coach.contractLength}
                </div>
              </div>
            </div>

            {POSITION_LIST.map((pos) => {
              const list = inspectTeam.roster.filter((p) => p.position === pos);
              const isCollapsed = collapsedPos[pos];
              return (
                <div key={pos} className={`rounded-lg border overflow-hidden ${cardClass}`}>
                  <button
                    onClick={() => setCollapsedPos((prev) => ({ ...prev, [pos]: !prev[pos] }))}
                    className="w-full px-3 py-2 bg-black/25 flex items-center justify-between text-xs font-bold cursor-pointer"
                  >
                    <span>
                      {pos} ({list.length} players)
                    </span>
                    <ChevronDown className={`w-4 h-4 transition ${isCollapsed ? '-rotate-90' : ''}`} />
                  </button>
                  {!isCollapsed && (
                    <div className="divide-y divide-white/10">
                      {list.map((p, idx) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPlayer(p)}
                          className="w-full text-left px-3 py-2 hover:bg-white/5 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div>
                            <span className="opacity-50 mr-1.5">#{idx + 1}</span>
                            <span className="font-bold">{p.name}</span>{' '}
                            <span className="opacity-75">[{getYearStr(p.year)}]</span>
                            {p.isRedshirt && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                                RS
                              </span>
                            )}
                            {p.isInjured && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#f14e4e]/25 text-[#f14e4e] text-[10px]">
                                {p.injury?.description} ({p.injury?.duration}w)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="opacity-75 text-[11px] hidden sm:inline">
                              {getPlayerStatSummary(p)}
                            </span>
                            <span className="font-mono font-bold text-[#bcdff0]">Ovr {p.ratOvr}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'SCHEDULE' && (
          <div className="space-y-1.5">
            {inspectTeam.scheduleIds.map((gid) => {
              const g = league.games[gid];
              if (!g) return null;
              const isHome = g.homeAbbr === inspectTeam.abbr;
              const opp = league.teams[isHome ? g.awayAbbr : g.homeAbbr];
              const myScore = isHome ? g.homeScore : g.awayScore;
              const oppScore = isHome ? g.awayScore : g.homeScore;
              const won = g.hasPlayed && myScore > oppScore;
              const lost = g.hasPlayed && myScore < oppScore;
              const oppRank = isHome ? g.awayPollRankAtGame : g.homePollRankAtGame;

              return (
                <button
                  key={gid}
                  onClick={() => setSelectedGame(g)}
                  className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs transition cursor-pointer ${cardClass} hover:border-[#5994DE]`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-12 text-center py-1 rounded font-bold text-[11px] text-white ${
                        won ? 'bg-[#5994DE]' : lost ? 'bg-[#f14e4e]' : 'bg-[#607d8b]'
                      }`}
                    >
                      {g.hasPlayed ? (won ? `W` : `L`) : `Wk ${g.week}`}
                    </span>
                    <div>
                      <div className="font-bold">
                        {isHome ? 'vs' : '@'} {oppRank <= 25 ? `#${oppRank} ` : ''}
                        {opp?.name} ({opp?.wins}-{opp?.losses})
                      </div>
                      <div className="text-[11px] opacity-70">
                        Week {g.week} • {g.gameName}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-sm">
                    {g.hasPlayed ? `${myScore} - ${oppScore}` : 'Scout →'}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'SCORES' && (
          <div className={`rounded-lg border p-3 ${cardClass}`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0]">Weekly Scoreboard</h3>
              <select
                value={scoresWeek}
                onChange={(e) => setScoresWeek(Number(e.target.value))}
                className={`text-xs rounded border px-2.5 py-1 ${selectClass}`}
              >
                {Array.from({ length: 15 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    {w <= 12 ? `Week ${w}` : w === 13 ? 'Conf Championships' : w === 14 ? 'Bowls & CFP Semis' : 'National Championship'}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs">
              {Object.values(league.games)
                .filter((g) => g.week === scoresWeek && g.hasPlayed)
                .map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGame(g)}
                    className="p-2 rounded bg-black/15 hover:bg-black/30 flex justify-between items-center text-left cursor-pointer"
                  >
                    <span>
                      <span className={g.awayScore > g.homeScore ? 'font-bold text-[#00ffcc]' : 'opacity-80'}>
                        {g.awayPollRankAtGame <= 25 ? `#${g.awayPollRankAtGame} ` : ''}
                        {g.awayAbbr} {g.awayScore}
                      </span>
                      <span className="mx-1.5 opacity-50">@</span>
                      <span className={g.homeScore > g.awayScore ? 'font-bold text-[#00ffcc]' : 'opacity-80'}>
                        {g.homePollRankAtGame <= 25 ? `#${g.homePollRankAtGame} ` : ''}
                        {g.homeAbbr} {g.homeScore}
                      </span>
                    </span>
                    <span className="text-[10px] opacity-65">{g.gameName}</span>
                  </button>
                ))}
              {Object.values(league.games).filter((g) => g.week === scoresWeek && g.hasPlayed).length === 0 && (
                <div className="opacity-65 italic col-span-2">No games played in this week yet.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'STANDINGS' && (
          <div className="space-y-3">
            {league.conferences.map((conf) => {
              const sorted = getSortedConferenceTeams(league, conf);
              return (
                <div key={conf.confName} className={`rounded-lg border p-3 ${cardClass}`}>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-sm text-[#bcdff0]">
                      {conf.confName} <span className="text-xs opacity-70">(Pres {conf.confPrestige})</span>
                    </h3>
                    {conf.confTV && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-black/25 opacity-80">
                        {conf.tvName} (+${conf.confTVBonus}/yr)
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-white/10 text-xs">
                    {sorted.map((t, idx) => (
                      <button
                        key={t.abbr}
                        onClick={() => {
                          setInspectAbbr(t.abbr);
                          setActiveTab('SCHEDULE');
                        }}
                        className={`w-full text-left py-1.5 px-1 flex justify-between items-center hover:bg-white/5 cursor-pointer ${
                          t.abbr === userTeam.abbr ? 'text-[#00ffcc] font-bold' : ''
                        }`}
                      >
                        <span>
                          {idx + 1}. #{t.rankTeamPollScore} {t.name}{' '}
                          {t.confChampion === 'CC' && <span className="text-amber-400">[CC]</span>}
                          {t.natChampWL === 'NCW' && <span className="text-[#00ffcc]">[NC]</span>}
                        </span>
                        <span className="font-mono">
                          {t.wins}-{t.losses} ({t.confWins}-{t.confLosses})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'RANKINGS' && (
          <div className={`rounded-lg border p-3 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0]">League Rankings</h3>
              <select
                value={rankingsMode}
                onChange={(e) => setRankingsMode(e.target.value as typeof rankingsMode)}
                className={`text-xs rounded border px-2.5 py-1 ${selectClass}`}
              >
                <option value="POLL">AP Poll Rankings</option>
                <option value="PRESTIGE">Team Prestige</option>
                <option value="PPG">Points Per Game</option>
                <option value="OPPG">Opp Points Per Game</option>
                <option value="YPG">Yards Per Game</option>
                <option value="PASS_LEAD">Passing Leaders</option>
                <option value="RUSH_LEAD">Rushing Leaders</option>
                <option value="REC_LEAD">Receiving Leaders</option>
                <option value="DEF_LEAD">Tackles Leaders</option>
              </select>
            </div>

            {['POLL', 'PRESTIGE', 'PPG', 'OPPG', 'YPG'].includes(rankingsMode) ? (
              <div className="divide-y divide-white/10 text-xs">
                {sortedTeamsForRankings.map((t, i) => {
                  const games = Math.max(1, t.wins + t.losses);
                  const statVal =
                    rankingsMode === 'POLL'
                      ? `${t.teamPollScore} pts`
                      : rankingsMode === 'PRESTIGE'
                        ? `Pres ${t.teamPrestige}`
                        : rankingsMode === 'PPG'
                          ? `${(t.teamPoints / games).toFixed(1)} PPG`
                          : rankingsMode === 'OPPG'
                            ? `${(t.teamOppPoints / games).toFixed(1)} OPPG`
                            : `${(t.teamYards / games).toFixed(1)} YPG`;
                  return (
                    <button
                      key={t.abbr}
                      onClick={() => {
                        setInspectAbbr(t.abbr);
                        setActiveTab('SCHEDULE');
                      }}
                      className={`w-full text-left py-2 px-1 flex justify-between items-center hover:bg-white/5 cursor-pointer ${
                        t.abbr === userTeam.abbr ? 'text-[#00ffcc] font-bold' : ''
                      }`}
                    >
                      <span>
                        <span className="font-mono w-8 inline-block opacity-70">#{i + 1}</span>
                        {t.name} <span className="opacity-65">({t.wins}-{t.losses})</span>
                      </span>
                      <span className="font-mono font-bold text-[#bcdff0]">{statVal}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-white/10 text-xs">
                {playerLeaders.map(({ player, team }, i) => (
                  <button
                    key={player.id}
                    onClick={() => setSelectedPlayer(player)}
                    className="w-full text-left py-2 px-1 flex justify-between items-center hover:bg-white/5 cursor-pointer"
                  >
                    <span>
                      <span className="font-mono w-8 inline-block opacity-70">#{i + 1}</span>
                      <strong>{player.position}</strong> {player.name} ({team.abbr})
                    </span>
                    <span className="font-mono text-[#bcdff0]">{getPlayerStatSummary(player)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Action Bar */}
      <footer className="bg-[#262222] border-t border-[#3d3d3d] px-3 py-2.5 flex items-center gap-2">
        <button
          onClick={() => setShowDepthChart(true)}
          className="px-3 py-2.5 rounded text-xs font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Users className="w-4 h-4" /> Depth Chart
        </button>

        <button
          onClick={handlePlayWeek}
          className="flex-1 py-2.5 px-4 rounded text-xs sm:text-sm font-bold uppercase tracking-wider bg-[#5994DE] hover:bg-[#4a78ec] text-white flex items-center justify-center gap-2 shadow cursor-pointer"
        >
          {league.phase === 'POSTSEASON_SUMMARY' ? <Award className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {primaryButtonLabel}
        </button>

        <button
          onClick={() => setShowPlaybook(true)}
          className="px-3 py-2.5 rounded text-xs font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ClipboardList className="w-4 h-4" /> Playbook
        </button>
      </footer>

      {/* Postseason Summary Banner Modal */}
      {league.phase === 'POSTSEASON_SUMMARY' && !popupGame && !menuDialog && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-lg border p-5 space-y-3 ${cardClass}`}>
            <div className="flex items-center gap-2 text-[#00ffcc]">
              <Trophy className="w-5 h-5" />
              <h2 className="text-lg font-bold">{league.year} Season Complete!</h2>
            </div>
            <div className="text-xs space-y-2 bg-black/20 p-3 rounded border border-white/10">
              <div>
                <strong>{userTeam.name}</strong> finished ranked <strong>#{userTeam.rankTeamPollScore}</strong> with a{' '}
                <strong>{userTeam.wins}-{userTeam.losses}</strong> record.
              </div>
              {userTeam.lastPrestigeBreakdown && (
                <div className="space-y-0.5 pt-1 border-t border-white/10">
                  <div>Starting Prestige: {userTeam.lastPrestigeBreakdown.startPrestige}</div>
                  <div>Performance Change: {userTeam.lastPrestigeBreakdown.perfPts >= 0 ? `+${userTeam.lastPrestigeBreakdown.perfPts}` : userTeam.lastPrestigeBreakdown.perfPts}</div>
                  {userTeam.lastPrestigeBreakdown.ccPts > 0 && <div>Conf Champ Bonus: +{userTeam.lastPrestigeBreakdown.ccPts}</div>}
                  {userTeam.lastPrestigeBreakdown.ncwPts > 0 && <div>CFP / Title Bonus: +{userTeam.lastPrestigeBreakdown.ncwPts}</div>}
                  <div className="font-bold text-[#bcdff0] pt-1">
                    New Prestige: {userTeam.lastPrestigeBreakdown.newPrestige}
                  </div>
                </div>
              )}
              {league.seasonAwards && (
                <div className="pt-2 border-t border-white/10">
                  <div>
                    <strong>POTY (Heisman):</strong> {league.seasonAwards.heisman?.pos}{' '}
                    {league.seasonAwards.heisman?.name} ({league.seasonAwards.heisman?.teamAbbr})
                  </div>
                  <div>
                    <strong>National Champion:</strong>{' '}
                    {Object.values(league.teams).find((t) => t.natChampWL === 'NCW')?.name || 'N/A'}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                onClick={() => setMenuDialog('AWARDS')}
                className="px-3.5 py-2 rounded text-xs font-bold bg-[#607d8b] text-white cursor-pointer flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" /> View Awards & Draft
              </button>
              <button
                onClick={handlePlayWeek}
                className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white cursor-pointer"
              >
                Enter Offseason & Recruiting →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-modals */}
      {showCoachingStaff && (
        <CoachingStaffModal
          league={league}
          team={inspectTeam}
          darkTheme={darkTheme}
          onUpdate={onUpdate}
          onClose={() => setShowCoachingStaff(false)}
        />
      )}
      {showDepthChart && (
        <DepthChartModal
          league={league}
          darkTheme={darkTheme}
          onUpdate={onUpdate}
          onClose={() => setShowDepthChart(false)}
        />
      )}
      {showPlaybook && (
        <PlaybookModal
          league={league}
          darkTheme={darkTheme}
          onUpdate={onUpdate}
          onClose={() => setShowPlaybook(false)}
        />
      )}
      {selectedPlayer && (() => {
        const ownerTeam =
          Object.values(league.teams).find((t) =>
            t.roster.some((p) => p.id === selectedPlayer.id)
          ) || inspectTeam;
        return (
          <PlayerModal
            player={selectedPlayer}
            teamName={ownerTeam.name}
            hcTalent={ownerTeam.coach.ratTalent}
            showPotential={league.showPotential}
            darkTheme={darkTheme}
            onSave={() => {
              sortRosterByPosAndOvr(ownerTeam.roster);
              updateTeamTalentRatings(ownerTeam);
              onUpdate();
            }}
            onClose={() => setSelectedPlayer(null)}
          />
        );
      })()}
      {(selectedGame || popupGame) && (
        <GameModal
          game={(selectedGame || popupGame)!}
          league={league}
          darkTheme={darkTheme}
          onClose={() => {
            setSelectedGame(null);
            setPopupGame(null);
          }}
        />
      )}
      {menuDialog && (
        <MenuDialogModal
          type={menuDialog}
          league={league}
          inspectTeamAbbr={inspectTeam.abbr}
          darkTheme={darkTheme}
          onUpdate={onUpdate}
          onClose={() => setMenuDialog(null)}
          onReturnHome={onReturnHome}
        />
      )}
    </div>
  );
};
