import React, { useMemo, useState } from 'react';
import { League } from '../engine/types';
import { randomName } from '../engine/players';

interface TeamSelectModalProps {
  league: League;
  darkTheme: boolean;
  onConfirm: (abbr: string, coachName: string) => void;
  onCancel: () => void;
}

export const TeamSelectModal: React.FC<TeamSelectModalProps> = ({
  league,
  darkTheme,
  onConfirm,
  onCancel,
}) => {
  const isChallenge = league.gameMode === 'CAREER_CHALLENGE';
  const eligibleTeams = useMemo(() => {
    return Object.values(league.teams)
      .filter((t) => (!isChallenge ? true : t.teamPrestige <= 55))
      .sort((a, b) => b.teamPrestige - a.teamPrestige);
  }, [league, isChallenge]);

  const [selectedConf, setSelectedConf] = useState<string>('ALL');
  const [selectedAbbr, setSelectedAbbr] = useState<string>(eligibleTeams[0]?.abbr || league.userTeamAbbr);
  const [coachName, setCoachName] = useState<string>(() => randomName());

  const filteredTeams = useMemo(() => {
    if (selectedConf === 'ALL') return eligibleTeams;
    return eligibleTeams.filter((t) => t.conference === selectedConf);
  }, [eligibleTeams, selectedConf]);

  const activeTeam = league.teams[selectedAbbr] || filteredTeams[0];

  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';
  const inputClass = darkTheme
    ? 'bg-[#1e1e1e] border-[#555] text-white'
    : 'bg-gray-50 border-gray-300 text-gray-900';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-lg border p-5 max-h-[90vh] flex flex-col ${cardClass}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold">Select Your Program</h2>
            <p className="text-xs opacity-75">
              {isChallenge
                ? 'Challenge Mode: Only programs with ≤ 55 prestige are eligible.'
                : 'Choose any university across all conferences.'}
            </p>
          </div>
          <select
            value={selectedConf}
            onChange={(e) => {
              const c = e.target.value;
              setSelectedConf(c);
              const first =
                c === 'ALL'
                  ? eligibleTeams[0]
                  : eligibleTeams.find((t) => t.conference === c);
              if (first) setSelectedAbbr(first.abbr);
            }}
            className={`text-xs rounded border px-2.5 py-1.5 ${inputClass}`}
          >
            <option value="ALL">All Conferences ({eligibleTeams.length})</option>
            {league.conferences.map((c) => (
              <option key={c.confName} value={c.confName}>
                {c.confName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
          <div className="overflow-y-auto border rounded border-white/10 divide-y divide-white/10 max-h-72 md:max-h-80">
            {filteredTeams.map((t) => (
              <button
                key={t.abbr}
                onClick={() => setSelectedAbbr(t.abbr)}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition ${
                  selectedAbbr === t.abbr
                    ? 'bg-[#5994DE] text-white font-bold'
                    : 'hover:bg-white/5'
                }`}
              >
                <span>
                  <span className="opacity-70 mr-1.5">#{t.projectedPollRank}</span>
                  {t.name} <span className="opacity-70">({t.conference})</span>
                </span>
                <span className="font-mono font-bold">Pres {t.teamPrestige}</span>
              </button>
            ))}
          </div>

          {activeTeam && (
            <div className="flex flex-col justify-between space-y-3 p-3 rounded border border-white/10 bg-black/15">
              <div className="space-y-2">
                <div className="text-base font-bold text-[#bcdff0]">
                  {activeTeam.name} ({activeTeam.abbr})
                </div>
                <div className="text-xs opacity-80">
                  {activeTeam.conference} • {activeTeam.division} Division • Rival: {activeTeam.rivalAbbr}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                  <div className="p-2 rounded bg-black/20">
                    <div className="opacity-65 text-[10px] uppercase">Prestige</div>
                    <div className="font-bold text-sm">{activeTeam.teamPrestige}</div>
                  </div>
                  <div className="p-2 rounded bg-black/20">
                    <div className="opacity-65 text-[10px] uppercase">Proj. Rank</div>
                    <div className="font-bold text-sm">#{activeTeam.projectedPollRank}</div>
                  </div>
                  <div className="p-2 rounded bg-black/20">
                    <div className="opacity-65 text-[10px] uppercase">Off Talent</div>
                    <div className="font-bold text-sm">{activeTeam.teamOffTalent}</div>
                  </div>
                  <div className="p-2 rounded bg-black/20">
                    <div className="opacity-65 text-[10px] uppercase">Def Talent</div>
                    <div className="font-bold text-sm">{activeTeam.teamDefTalent}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider opacity-75">
                  Head Coach Name
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coachName}
                    onChange={(e) => setCoachName(e.target.value)}
                    placeholder="First Last"
                    className={`flex-1 text-xs rounded border px-2.5 py-2 ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setCoachName(randomName())}
                    className="px-2.5 py-1.5 rounded text-xs font-semibold bg-[#607d8b] text-white cursor-pointer"
                  >
                    Random
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-white/10">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded text-xs font-bold border border-white/20 hover:bg-white/10 cursor-pointer"
          >
            Back
          </button>
          <button
            disabled={!activeTeam || !coachName.trim()}
            onClick={() => activeTeam && onConfirm(activeTeam.abbr, coachName.trim())}
            className="px-5 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white disabled:opacity-50 cursor-pointer"
          >
            Take Job & Begin Season
          </button>
        </div>
      </div>
    </div>
  );
};
