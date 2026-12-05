import React, { useState } from 'react';
import { DEFENSE_PLAYBOOKS, OFFENSE_PLAYBOOKS } from '../engine/data';
import { Game, League } from '../engine/types';

interface GameModalProps {
  game: Game;
  league: League;
  darkTheme: boolean;
  onClose: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({ game, league, darkTheme, onClose }) => {
  const home = league.teams[game.homeAbbr];
  const away = league.teams[game.awayAbbr];
  const [tab, setTab] = useState<'SUMMARY' | 'BOX' | 'LOG'>('SUMMARY');

  if (!home || !away) return null;

  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';

  if (!game.hasPlayed) {
    // Pre-game Scouting Report
    const hGP = Math.max(1, home.wins + home.losses);
    const aGP = Math.max(1, away.wins + away.losses);
    return (
      <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
        <div className={`w-full max-w-xl rounded-lg border p-5 max-h-[88vh] flex flex-col ${cardClass}`}>
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#bcdff0] font-semibold">
                Week {game.week} • {game.gameName} • Scouting Report
              </div>
              <h2 className="text-lg font-bold">
                #{away.rankTeamPollScore} {away.name} ({away.wins}-{away.losses}) @ #{home.rankTeamPollScore}{' '}
                {home.name} ({home.wins}-{home.losses})
              </h2>
            </div>
            <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">
              ✕
            </button>
          </div>

          <div className="overflow-y-auto space-y-3 text-xs flex-1">
            <div className="grid grid-cols-3 gap-2 text-center font-bold bg-black/20 p-2 rounded">
              <div className="text-[#bcdff0]">{away.abbr}</div>
              <div className="opacity-60">CATEGORY</div>
              <div className="text-[#bcdff0]">{home.abbr}</div>
            </div>
            {[
              ['Prestige', `${away.teamPrestige}`, `${home.teamPrestige}`],
              ['Offense Talent', `${away.teamOffTalent}`, `${home.teamOffTalent}`],
              ['Defense Talent', `${away.teamDefTalent}`, `${home.teamDefTalent}`],
              ['Off Playbook', OFFENSE_PLAYBOOKS[away.playbookOffNum]?.name, OFFENSE_PLAYBOOKS[home.playbookOffNum]?.name],
              ['Def Playbook', DEFENSE_PLAYBOOKS[away.playbookDefNum]?.name, DEFENSE_PLAYBOOKS[home.playbookDefNum]?.name],
              ['Points / Game', (away.teamPoints / aGP).toFixed(1), (home.teamPoints / hGP).toFixed(1)],
              ['Opp PPG', (away.teamOppPoints / aGP).toFixed(1), (home.teamOppPoints / hGP).toFixed(1)],
              ['Yards / Game', (away.teamYards / aGP).toFixed(0), (home.teamYards / hGP).toFixed(0)],
              ['Opp YPG', (away.teamOppYards / aGP).toFixed(0), (home.teamOppYards / hGP).toFixed(0)],
              ['Head Coach', `${away.coach.name} (${away.coach.ratOvr})`, `${home.coach.name} (${home.coach.ratOvr})`],
            ].map(([label, aVal, hVal]) => (
              <div key={label} className="grid grid-cols-3 gap-2 text-center py-1.5 border-b border-white/10">
                <div className="font-semibold">{aVal}</div>
                <div className="opacity-70">{label}</div>
                <div className="font-semibold">{hVal}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-end mt-4">
            <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-lg border p-5 max-h-[90vh] flex flex-col ${cardClass}`}>
        <div className="flex items-start justify-between mb-3 pb-3 border-b border-white/10">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#bcdff0] font-semibold">
              Week {game.week} • {game.gameName} {game.numOT > 0 ? `(${game.numOT}OT)` : '• FINAL'}
            </div>
            <div className="text-xl font-bold mt-1">
              <span className={game.awayScore > game.homeScore ? 'text-[#00ffcc]' : 'opacity-80'}>
                #{game.awayPollRankAtGame} {away.name} {game.awayScore}
              </span>
              <span className="mx-2 opacity-50">@</span>
              <span className={game.homeScore > game.awayScore ? 'text-[#00ffcc]' : 'opacity-80'}>
                #{game.homePollRankAtGame} {home.name} {game.homeScore}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">
            ✕
          </button>
        </div>

        {/* Quarter Scoreboard */}
        <div className="overflow-x-auto mb-3">
          <table className="w-full text-xs text-center border border-white/10 rounded">
            <thead className="bg-black/25">
              <tr>
                <th className="py-1.5 px-2 text-left">Team</th>
                <th>Q1</th>
                <th>Q2</th>
                <th>Q3</th>
                <th>Q4</th>
                {game.numOT > 0 && <th>OT</th>}
                <th className="font-bold">F</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              <tr>
                <td className="py-1.5 px-2 text-left font-bold">{away.abbr}</td>
                <td>{game.awayQScore[0]}</td>
                <td>{game.awayQScore[1]}</td>
                <td>{game.awayQScore[2]}</td>
                <td>{game.awayQScore[3]}</td>
                {game.numOT > 0 && <td>{game.awayQScore[4]}</td>}
                <td className="font-bold text-[#bcdff0]">{game.awayScore}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 text-left font-bold">{home.abbr}</td>
                <td>{game.homeQScore[0]}</td>
                <td>{game.homeQScore[1]}</td>
                <td>{game.homeQScore[2]}</td>
                <td>{game.homeQScore[3]}</td>
                {game.numOT > 0 && <td>{game.homeQScore[4]}</td>}
                <td className="font-bold text-[#bcdff0]">{game.homeScore}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-3">
          {(['SUMMARY', 'BOX', 'LOG'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                tab === t ? 'bg-[#5994DE] text-white' : 'bg-black/20 hover:bg-black/30'
              }`}
            >
              {t === 'SUMMARY' ? 'Team Stats' : t === 'BOX' ? 'Box Score' : 'Play-by-Play'}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 text-xs pr-1">
          {tab === 'SUMMARY' && (
            <div className="space-y-1.5">
              {[
                ['Total Yards', game.awayYards, game.homeYards],
                ['Passing Yards', game.awayPassYards, game.homePassYards],
                ['Rushing Yards', game.awayRushYards, game.homeRushYards],
                ['Turnovers', game.awayTOs, game.homeTOs],
              ].map(([lbl, aV, hV]) => (
                <div key={String(lbl)} className="grid grid-cols-3 text-center py-2 border-b border-white/10">
                  <div className="font-mono font-bold">{aV}</div>
                  <div className="opacity-70">{lbl}</div>
                  <div className="font-mono font-bold">{hV}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'BOX' && (
            <div className="space-y-4">
              {[
                { team: away, box: game.awayBox },
                { team: home, box: game.homeBox },
              ].map(({ team, box }) => (
                <div key={team.abbr} className="space-y-1">
                  <div className="font-bold text-[#bcdff0] text-sm border-b border-white/10 pb-1">
                    {team.name} Performers
                  </div>
                  {box
                    .filter((b) => (b.passAtt || 0) > 0 || (b.rushAtt || 0) > 0 || (b.receptions || 0) > 0 || (b.tackles || 0) > 1 || (b.fgAtt || 0) > 0)
                    .map((b) => (
                      <div key={b.playerId} className="flex justify-between py-1 border-b border-white/5">
                        <span>
                          <span className="font-bold text-[#607d8b] mr-1">{b.position}</span>
                          {b.name}
                        </span>
                        <span className="font-mono text-[11px] opacity-85">
                          {(b.passAtt || 0) > 0 && `${b.passComp || 0}/${b.passAtt} ${b.passYards || 0}y ${b.passTD || 0}TD ${b.passInt || 0}INT `}
                          {(b.rushAtt || 0) > 0 && `${b.rushAtt}car ${b.rushYards || 0}y ${b.rushTD || 0}TD `}
                          {(b.receptions || 0) > 0 && `${b.receptions}rec ${b.recYards || 0}y ${b.recTD || 0}TD `}
                          {(b.tackles || 0) > 0 && `${b.tackles}tkl ${b.sacks ? `${b.sacks}sck ` : ''}${b.interceptions ? `${b.interceptions}int` : ''}`}
                          {(b.fgAtt || 0) > 0 && `${b.fgMade || 0}/${b.fgAtt} FG`}
                        </span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          )}

          {tab === 'LOG' && (
            <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed bg-black/25 p-3 rounded">
              {game.gameEventLog || 'No play-by-play logged.'}
            </pre>
          )}
        </div>

        <div className="flex justify-end mt-4 pt-2 border-t border-white/10">
          <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
