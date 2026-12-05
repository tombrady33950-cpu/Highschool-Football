import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { DEFENSE_PLAYBOOKS, OFFENSE_PLAYBOOKS, STATES } from '../engine/data';
import { updateTeamTalentRatings } from '../engine/gameSim';
import {
  applyUniversalProRel,
  ensureUpcomingFreshmanClass,
  getSortedConferenceTeams,
  replaceUpcomingFreshmanClass,
} from '../engine/leagueSim';
import {
  clamp,
  computePlayerOverall,
  getCoachCareerScore,
  getCoachStatusLabel,
  getHeightStr,
  getLetterGrade,
  getPersonalityLabel,
  getPotentialOverall,
  getYearStr,
  POSITION_ATTR_LABELS,
  POSITION_LIST,
  POSITION_STARTERS,
} from '../engine/players';
import {
  deleteSaveSlot,
  exportFreshmanClassCSV,
  exportFreshmanClassJSON,
  exportLeagueJSON,
  importCustomCoachesCSV,
  importCustomRosterCSV,
  listSaveSlots,
  listSaveSlotsFast,
  parseFreshmanClassImport,
  saveLeagueToSlot,
} from '../engine/storage';
import { League, Player, Position } from '../engine/types';

export const DepthChartModal: React.FC<{
  league: League;
  darkTheme: boolean;
  onUpdate: () => void;
  onClose: () => void;
}> = ({ league, darkTheme, onUpdate, onClose }) => {
  const team = league.teams[league.userTeamAbbr];
  const [selectedPos, setSelectedPos] = useState<Position>('QB');
  const posPlayers = team.roster.filter((p) => p.position === selectedPos);
  const starters = POSITION_STARTERS[selectedPos];
  const canRedshirt = league.currentWeek <= 4;

  const movePlayer = (playerId: string, dir: -1 | 1) => {
    const indices = team.roster
      .map((p, i) => (p.position === selectedPos ? i : -1))
      .filter((i) => i !== -1);
    const localIdx = indices.findIndex((idx) => team.roster[idx].id === playerId);
    const swapLocal = localIdx + dir;
    if (localIdx < 0 || swapLocal < 0 || swapLocal >= indices.length) return;
    const a = indices[localIdx];
    const b = indices[swapLocal];
    const tmp = team.roster[a];
    team.roster[a] = team.roster[b];
    team.roster[b] = tmp;
    updateTeamTalentRatings(team);
    onUpdate();
  };

  const toggleRedshirt = (p: Player) => {
    if (!canRedshirt || p.wasRedshirt || p.year >= 4) return;
    p.isRedshirt = !p.isRedshirt;
    updateTeamTalentRatings(team);
    onUpdate();
  };

  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className={`w-full max-w-xl rounded-lg border p-5 max-h-[88vh] flex flex-col ${cardClass}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold">{team.name} Depth Chart & Redshirts</h2>
            <p className="text-xs opacity-75">
              Starters needed at {selectedPos}: {starters}. Redshirts can be toggled through Week 4.
            </p>
          </div>
          <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">
            ✕
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {POSITION_LIST.map((pos) => (
            <button
              key={pos}
              onClick={() => setSelectedPos(pos)}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                selectedPos === pos ? 'bg-[#5994DE] text-white' : 'bg-black/20 hover:bg-black/30'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 divide-y divide-white/10">
          {posPlayers.map((p, idx) => {
            const isStarter = idx < starters && !p.isRedshirt && !p.isInjured;
            return (
              <div key={p.id} className="py-2 px-1 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold flex items-center gap-2">
                    <span className={isStarter ? 'text-[#00ffcc]' : 'opacity-50'}>#{idx + 1}</span>
                    <span>
                      {p.name} [{getYearStr(p.year)}]
                    </span>
                    {isStarter && (
                      <span className="px-1.5 py-0.5 rounded bg-[#00ffcc]/15 text-[#00ffcc] text-[10px]">
                        STARTER
                      </span>
                    )}
                    {p.isRedshirt && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                        REDSHIRT
                      </span>
                    )}
                    {p.isInjured && (
                      <span className="px-1.5 py-0.5 rounded bg-[#f14e4e]/25 text-[#f14e4e] text-[10px]">
                        INJ ({p.injury?.duration}w)
                      </span>
                    )}
                  </div>
                  <div className="opacity-70 text-[11px]">
                    Ovr: {p.ratOvr} • Pot: {getLetterGrade(p.ratPot)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {canRedshirt && !p.wasRedshirt && p.year < 4 && (
                    <button
                      onClick={() => toggleRedshirt(p)}
                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                        p.isRedshirt ? 'bg-amber-600 text-white' : 'bg-black/25 hover:bg-black/40'
                      }`}
                    >
                      {p.isRedshirt ? 'Remove RS' : 'Redshirt'}
                    </button>
                  )}
                  <button
                    onClick={() => movePlayer(p.id, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded bg-black/25 hover:bg-black/40 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => movePlayer(p.id, 1)}
                    disabled={idx === posPlayers.length - 1}
                    className="p-1 rounded bg-black/25 hover:bg-black/40 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export const PlaybookModal: React.FC<{
  league: League;
  darkTheme: boolean;
  onUpdate: () => void;
  onClose: () => void;
}> = ({ league, darkTheme, onUpdate, onClose }) => {
  const team = league.teams[league.userTeamAbbr];
  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-lg border p-5 max-h-[88vh] flex flex-col ${cardClass}`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">{team.name} Coaching Strategy & Playbooks</h2>
          <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">
            ✕
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 pr-1">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
              Offensive Playbook
            </h3>
            <div className="space-y-2">
              {OFFENSE_PLAYBOOKS.map((pb) => (
                <button
                  key={pb.id}
                  onClick={() => {
                    team.playbookOffNum = pb.id;
                    onUpdate();
                  }}
                  className={`w-full text-left p-2.5 rounded border text-xs transition cursor-pointer ${
                    team.playbookOffNum === pb.id
                      ? 'border-[#5994DE] bg-[#5994DE]/20'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <div className="font-bold">{pb.name}</div>
                  <div className="opacity-75 text-[11px] mt-0.5">{pb.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
              Defensive Playbook
            </h3>
            <div className="space-y-2">
              {DEFENSE_PLAYBOOKS.map((pb) => (
                <button
                  key={pb.id}
                  onClick={() => {
                    team.playbookDefNum = pb.id;
                    onUpdate();
                  }}
                  className={`w-full text-left p-2.5 rounded border text-xs transition cursor-pointer ${
                    team.playbookDefNum === pb.id
                      ? 'border-[#5994DE] bg-[#5994DE]/20'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <div className="font-bold">{pb.name}</div>
                  <div className="opacity-75 text-[11px] mt-0.5">{pb.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export const PlayerModal: React.FC<{
  player: Player;
  teamName: string;
  hcTalent: number;
  showPotential: boolean;
  darkTheme: boolean;
  onSave?: () => void;
  onClose: () => void;
}> = ({ player, teamName, hcTalent, showPotential, darkTheme, onSave, onClose }) => {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(player.name);
  const [position, setPosition] = useState<Position>(player.position);
  const [year, setYear] = useState(player.year);
  const [heightFeet, setHeightFeet] = useState(Math.floor(player.height / 12));
  const [heightInches, setHeightInches] = useState(player.height % 12);
  const [weight, setWeight] = useState(String(player.weight));
  const [homeState, setHomeState] = useState(player.homeState);
  const [recruitRating, setRecruitRating] = useState(player.recruitRating);
  const [personality, setPersonality] = useState(String(player.personality));
  const [ratPot, setRatPot] = useState(String(player.ratPot));
  const [ratFootIQ, setRatFootIQ] = useState(String(player.ratFootIQ));
  const [attr1, setAttr1] = useState(String(player.attr1));
  const [attr2, setAttr2] = useState(String(player.attr2));
  const [attr3, setAttr3] = useState(String(player.attr3));
  const [attr4, setAttr4] = useState(String(player.attr4));

  useEffect(() => {
    setEditing(false);
    setName(player.name);
    setPosition(player.position);
    setYear(player.year);
    setHeightFeet(Math.floor(player.height / 12));
    setHeightInches(player.height % 12);
    setWeight(String(player.weight));
    setHomeState(player.homeState);
    setRecruitRating(player.recruitRating);
    setPersonality(String(player.personality));
    setRatPot(String(player.ratPot));
    setRatFootIQ(String(player.ratFootIQ));
    setAttr1(String(player.attr1));
    setAttr2(String(player.attr2));
    setAttr3(String(player.attr3));
    setAttr4(String(player.attr4));
  }, [player]);

  const activePos = editing ? position : player.position;
  const labels = POSITION_ATTR_LABELS[activePos];
  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';
  const inputClass = darkTheme
    ? 'bg-[#1d1d1d] border-[#555] text-white'
    : 'bg-gray-50 border-gray-300 text-gray-900';

  const parseAttr = (raw: string, fallback: number) => {
    const n = parseInt(raw, 10);
    return Number.isNaN(n) ? fallback : clamp(n, 1, 99);
  };

  const previewA1 = parseAttr(attr1, player.attr1);
  const previewA2 = parseAttr(attr2, player.attr2);
  const previewA3 = parseAttr(attr3, player.attr3);
  const previewA4 = parseAttr(attr4, player.attr4);
  const previewPers = parseAttr(personality, player.personality);
  const previewPot = parseAttr(ratPot, player.ratPot);
  const previewIQ = parseAttr(ratFootIQ, player.ratFootIQ);
  const previewOvr = editing
    ? computePlayerOverall(position, previewA1, previewA2, previewA3, previewA4)
    : player.ratOvr;

  const handleSaveEdit = () => {
    const parsedWeight = parseInt(weight, 10);
    player.name = name.trim() || player.name;
    player.position = position;
    player.year = clamp(year, 0, 4);
    player.height = clamp(heightFeet, 4, 7) * 12 + clamp(heightInches, 0, 11);
    player.weight = Number.isNaN(parsedWeight) ? player.weight : clamp(parsedWeight, 120, 450);
    player.homeState = clamp(homeState, 0, STATES.length - 1);
    player.recruitRating = clamp(recruitRating, 0, 5);
    player.isWalkOn = player.recruitRating === 0;
    player.personality = previewPers;
    player.ratPot = previewPot;
    player.ratFootIQ = previewIQ;
    player.attr1 = previewA1;
    player.attr2 = previewA2;
    player.attr3 = previewA3;
    player.attr4 = previewA4;
    player.ratOvr = computePlayerOverall(
      player.position,
      player.attr1,
      player.attr2,
      player.attr3,
      player.attr4
    );
    setEditing(false);
    onSave?.();
  };

  const handleCancelEdit = () => {
    setName(player.name);
    setPosition(player.position);
    setYear(player.year);
    setHeightFeet(Math.floor(player.height / 12));
    setHeightInches(player.height % 12);
    setWeight(String(player.weight));
    setHomeState(player.homeState);
    setRecruitRating(player.recruitRating);
    setPersonality(String(player.personality));
    setRatPot(String(player.ratPot));
    setRatFootIQ(String(player.ratFootIQ));
    setAttr1(String(player.attr1));
    setAttr2(String(player.attr2));
    setAttr3(String(player.attr3));
    setAttr4(String(player.attr4));
    setEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className={`w-full max-w-md rounded-lg border p-5 max-h-[88vh] overflow-y-auto ${cardClass}`}>
        <div className="flex justify-between items-start mb-3 pb-2 border-b border-white/10 gap-3">
          {!editing ? (
            <div>
              <div className="text-xs text-[#bcdff0] font-bold">
                {teamName} • {player.position} • {getYearStr(player.year)}
              </div>
              <h2 className="text-xl font-bold">{player.name}</h2>
            </div>
          ) : (
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#bcdff0] font-bold mr-1">{teamName}</span>
                <select
                  aria-label="Position"
                  value={position}
                  onChange={(e) => setPosition(e.target.value as Position)}
                  className={`px-1.5 py-1 rounded border text-xs font-bold ${inputClass}`}
                >
                  {POSITION_LIST.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Year Level"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className={`px-1.5 py-1 rounded border text-xs font-bold ${inputClass}`}
                >
                  <option value={1}>Fr (Freshman)</option>
                  <option value={2}>So (Sophomore)</option>
                  <option value={3}>Jr (Junior)</option>
                  <option value={4}>Sr (Senior)</option>
                  <option value={0}>RS (Redshirt)</option>
                </select>
              </div>
              <input
                aria-label="Player Name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Player Name"
                className={`w-full px-2 py-1 rounded border text-sm font-bold ${inputClass}`}
              />
            </div>
          )}
          <div className="text-right shrink-0">
            <div className="text-2xl font-bold text-[#00ffcc]">{previewOvr}</div>
            <div className="text-[10px] uppercase opacity-70">Overall</div>
          </div>
        </div>

        {!editing ? (
          <>
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="p-2 rounded bg-black/20">
                Height / Weight: <strong>{getHeightStr(player.height)}, {player.weight} lbs</strong>
              </div>
              <div className="p-2 rounded bg-black/20">
                Home State: <strong>{STATES[player.homeState] || 'TX'}</strong>
              </div>
              <div className="p-2 rounded bg-black/20">
                Recruit Grade: <strong>{player.recruitRating === 0 ? 'Walk-On' : `${player.recruitRating}★`}</strong>
              </div>
              <div className="p-2 rounded bg-black/20">
                Personality: <strong>{getPersonalityLabel(player.personality)}</strong>
              </div>
              <div className="p-2 rounded bg-black/20">
                Potential: <strong>{getLetterGrade(player.ratPot)} {showPotential ? `(Peak ~${getPotentialOverall(player, hcTalent)})` : ''}</strong>
              </div>
              <div className="p-2 rounded bg-black/20">
                Football IQ / Dur: <strong>{getLetterGrade(player.ratFootIQ)} / {getLetterGrade(player.ratDur)}</strong>
              </div>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-1.5">Attributes</h3>
            <div className="grid grid-cols-2 gap-2 text-xs mb-4">
              {[
                [labels[0], player.attr1],
                [labels[1], player.attr2],
                [labels[2], player.attr3],
                [labels[3], player.attr4],
              ].map(([lbl, val]) => (
                <div key={String(lbl)} className="flex justify-between p-2 rounded bg-black/15">
                  <span>{lbl}</span>
                  <strong className="text-[#bcdff0]">
                    {val} ({getLetterGrade(Number(val))})
                  </strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="opacity-75">Height / Weight</div>
                <div className="flex items-center gap-1">
                  <select
                    aria-label="Height Feet"
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(Number(e.target.value))}
                    className={`px-1 py-1 rounded border text-xs ${inputClass}`}
                  >
                    {[4, 5, 6, 7].map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}&apos;
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Height Inches"
                    value={heightInches}
                    onChange={(e) => setHeightInches(Number(e.target.value))}
                    className={`px-1 py-1 rounded border text-xs ${inputClass}`}
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={i}>
                        {i}&quot;
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Weight"
                    type="number"
                    min={120}
                    max={450}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className={`w-16 px-1.5 py-1 rounded border text-xs ${inputClass}`}
                  />
                </div>
              </div>

              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="opacity-75">Home State</div>
                <select
                  aria-label="Home State"
                  value={homeState}
                  onChange={(e) => setHomeState(Number(e.target.value))}
                  className={`w-full px-1.5 py-1 rounded border text-xs ${inputClass}`}
                >
                  {STATES.map((st, idx) => (
                    <option key={st} value={idx}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="opacity-75">Recruit Grade</div>
                <select
                  aria-label="Recruit Grade"
                  value={recruitRating}
                  onChange={(e) => setRecruitRating(Number(e.target.value))}
                  className={`w-full px-1.5 py-1 rounded border text-xs ${inputClass}`}
                >
                  <option value={0}>Walk-On</option>
                  <option value={1}>1★</option>
                  <option value={2}>2★</option>
                  <option value={3}>3★</option>
                  <option value={4}>4★</option>
                  <option value={5}>5★</option>
                </select>
              </div>

              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="flex justify-between opacity-75">
                  <span>Personality</span>
                  <span className="text-[#bcdff0] font-semibold">{getPersonalityLabel(previewPers)}</span>
                </div>
                <input
                  aria-label="Personality"
                  type="number"
                  min={1}
                  max={99}
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputClass}`}
                />
              </div>

              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="flex justify-between opacity-75">
                  <span>Potential</span>
                  <span className="text-[#bcdff0] font-semibold">{getLetterGrade(previewPot)}</span>
                </div>
                <input
                  aria-label="Potential"
                  type="number"
                  min={1}
                  max={99}
                  value={ratPot}
                  onChange={(e) => setRatPot(e.target.value)}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputClass}`}
                />
              </div>

              <div className="p-2 rounded bg-black/20 space-y-1">
                <div className="flex justify-between opacity-75">
                  <span>Football IQ</span>
                  <span className="text-[#bcdff0] font-semibold">{getLetterGrade(previewIQ)}</span>
                </div>
                <input
                  aria-label="Football IQ"
                  type="number"
                  min={1}
                  max={99}
                  value={ratFootIQ}
                  onChange={(e) => setRatFootIQ(e.target.value)}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputClass}`}
                />
              </div>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-1.5">Attributes</h3>
            <div className="grid grid-cols-2 gap-2 text-xs mb-4">
              {[
                { lbl: labels[0], val: attr1, set: setAttr1, num: previewA1 },
                { lbl: labels[1], val: attr2, set: setAttr2, num: previewA2 },
                { lbl: labels[2], val: attr3, set: setAttr3, num: previewA3 },
                { lbl: labels[3], val: attr4, set: setAttr4, num: previewA4 },
              ].map((item) => (
                <div key={item.lbl} className="p-2 rounded bg-black/15 space-y-1">
                  <div className="flex justify-between">
                    <span>{item.lbl}</span>
                    <strong className="text-[#bcdff0]">{getLetterGrade(item.num)}</strong>
                  </div>
                  <input
                    aria-label={item.lbl}
                    type="number"
                    min={1}
                    max={99}
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    className={`w-full px-2 py-1 rounded border text-xs ${inputClass}`}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        <h3 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-1.5">Season & Career Stats</h3>
        <div className="text-xs space-y-1 bg-black/15 p-2.5 rounded">
          <div>
            Season: {player.seasonStats.gamesStarted} GS / {player.seasonStats.gamesPlayed} GP •{' '}
            {activePos === 'QB' && `${player.seasonStats.passComp}/${player.seasonStats.passAtt} ${player.seasonStats.passYards}y ${player.seasonStats.passTD}TD ${player.seasonStats.passInt}INT`}
            {activePos === 'RB' && `${player.seasonStats.rushAtt} att, ${player.seasonStats.rushYards} yds, ${player.seasonStats.rushTD} TD`}
            {(activePos === 'WR' || activePos === 'TE') && `${player.seasonStats.receptions} rec, ${player.seasonStats.recYards} yds, ${player.seasonStats.recTD} TD`}
            {activePos === 'K' && `${player.seasonStats.fgMade}/${player.seasonStats.fgAtt} FG, ${player.seasonStats.xpMade}/${player.seasonStats.xpAtt} XP`}
            {['DL', 'LB', 'CB', 'S'].includes(activePos) && `${player.seasonStats.tackles} tkl, ${player.seasonStats.sacks} sck, ${player.seasonStats.interceptions} int`}
            {activePos === 'OL' && `${player.seasonStats.wins} team wins`}
          </div>
          <div className="opacity-75">
            Career: {player.careerStats.gamesStarted + player.seasonStats.gamesStarted} GS •{' '}
            {player.careerHeismans + (player.wonHeisman ? 1 : 0)} POTY •{' '}
            {player.careerAllAmerican + (player.wonAllAmerican ? 1 : 0)} All-Amer
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          {!editing ? (
            <>
              <button
                onClick={() => setEditing(true)}
                className="px-4 py-2 rounded text-xs font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white cursor-pointer"
              >
                Edit
              </button>
              <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
                Close
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleCancelEdit}
                className="px-4 py-2 rounded text-xs font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white cursor-pointer"
              >
                Save Changes
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export type MenuDialogType =
  | 'AWARDS'
  | 'POSTSEASON_WATCH'
  | 'INCOMING_CLASS'
  | 'LEAGUE_HISTORY'
  | 'POLL_HISTORY'
  | 'TEAM_HISTORY'
  | 'LEAGUE_RECORDS'
  | 'TEAM_RECORDS'
  | 'COACH_DB'
  | 'HOF'
  | 'SETTINGS'
  | 'SAVE'
  | null;

export const MenuDialogModal: React.FC<{
  type: MenuDialogType;
  league: League;
  inspectTeamAbbr: string;
  darkTheme: boolean;
  onUpdate: () => void;
  onClose: () => void;
  onReturnHome: () => void;
}> = ({ type, league, inspectTeamAbbr, darkTheme, onUpdate, onClose, onReturnHome }) => {
  const userTeam = league.teams[league.userTeamAbbr];
  const inspectTeam = league.teams[inspectTeamAbbr] || userTeam;
  const [saveSlots, setSaveSlots] = useState(() => listSaveSlotsFast());
  const [savingSlot, setSavingSlot] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [teamNameEdit, setTeamNameEdit] = useState(inspectTeam.name);
  const [confNameEdit, setConfNameEdit] = useState(inspectTeam.conference);
  const [coachNameEdit, setCoachNameEdit] = useState(inspectTeam.coach.name);
  const [classPosFilter, setClassPosFilter] = useState<'ALL' | Position>('ALL');
  const [selectedProspect, setSelectedProspect] = useState<Player | null>(null);
  const rosterInputRef = useRef<HTMLInputElement>(null);
  const coachInputRef = useRef<HTMLInputElement>(null);
  const classImportRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedProspect(null);
    setMsg(null);
    if (type === 'SAVE') {
      let active = true;
      listSaveSlots().then((slots) => {
        if (active) setSaveSlots(slots);
      });
      return () => {
        active = false;
      };
    }
  }, [type]);

  if (!type) return null;
  const cardClass = darkTheme ? 'bg-[#2b2b2b] text-white border-[#444]' : 'bg-white text-gray-900 border-gray-300';
  const inputClass = darkTheme ? 'bg-[#1d1d1d] border-[#555] text-white' : 'bg-gray-50 border-gray-300 text-gray-900';

  const handleSaveSlot = async (slot: number) => {
    if (savingSlot !== null) return;
    setSavingSlot(slot);
    setMsg(null);
    const res = await saveLeagueToSlot(slot, league);
    const updated = await listSaveSlots();
    setSaveSlots(updated);
    setSavingSlot(null);
    setMsg(
      res.ok
        ? `Saved to Slot ${slot + 1}! (${res.sizeKB ?? '?'} KB)`
        : res.error || 'Failed to save league.'
    );
  };

  const handleDeleteSlot = async (slot: number) => {
    if (savingSlot !== null) return;
    await deleteSaveSlot(slot);
    setSaveSlots(await listSaveSlots());
    setMsg(`Deleted Slot ${slot + 1}.`);
  };

  const handleApplyEdits = () => {
    inspectTeam.name = teamNameEdit.trim() || inspectTeam.name;
    inspectTeam.coach.name = coachNameEdit.trim() || inspectTeam.coach.name;
    const oldConf = league.conferences.find((c) => c.confName === inspectTeam.conference);
    if (oldConf && confNameEdit.trim() && confNameEdit.trim() !== oldConf.confName) {
      const targetName = confNameEdit.trim();
      for (const a of oldConf.confTeams) {
        league.teams[a].conference = targetName;
      }
      oldConf.confName = targetName;
    }
    setMsg('Updated names!');
    onUpdate();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-lg border p-5 max-h-[88vh] flex flex-col ${cardClass}`}>
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
          <h2 className="text-lg font-bold">
            {type === 'AWARDS' && 'Post-Season Awards & NFL Mock Draft'}
            {type === 'POSTSEASON_WATCH' && 'Conference Championships & Bowl/CFP Watch'}
            {type === 'INCOMING_CLASS' &&
              (league.phase === 'RECRUITING'
                ? `${league.year} Incoming Freshman Class`
                : `Upcoming ${league.year + 1} Freshman Class`)}
            {type === 'LEAGUE_HISTORY' && 'League Championship History'}
            {type === 'POLL_HISTORY' && 'AP Poll History'}
            {type === 'TEAM_HISTORY' && `${inspectTeam.name} History`}
            {type === 'LEAGUE_RECORDS' && 'All-Time League Records'}
            {type === 'TEAM_RECORDS' && `${inspectTeam.name} Team Records`}
            {type === 'COACH_DB' && 'Coach Leaderboard & Career Stats'}
            {type === 'HOF' && 'Hall of Fame'}
            {type === 'SETTINGS' && 'Settings, Editor & Custom Data'}
            {type === 'SAVE' && 'Save League'}
          </h2>
          <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">
            ✕
          </button>
        </div>

        {msg && (
          <div className="mb-3 px-3 py-1.5 rounded bg-[#5994DE]/20 border border-[#5994DE] text-xs">{msg}</div>
        )}

        <div className="overflow-y-auto flex-1 text-xs space-y-3 pr-1">
          {type === 'AWARDS' && (
            league.seasonAwards ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded bg-black/20 border border-white/10">
                    <div className="text-[10px] uppercase text-amber-300 font-bold">Player of the Year (Heisman)</div>
                    <div className="font-bold text-sm mt-1">
                      {league.seasonAwards.heisman?.pos} {league.seasonAwards.heisman?.name} ({league.seasonAwards.heisman?.teamAbbr})
                    </div>
                    <div className="opacity-75 mt-0.5">{league.seasonAwards.heisman?.stats}</div>
                  </div>
                  <div className="p-3 rounded bg-black/20 border border-white/10">
                    <div className="text-[10px] uppercase text-[#bcdff0] font-bold">Defensive Player of the Year</div>
                    <div className="font-bold text-sm mt-1">
                      {league.seasonAwards.defPOTY?.pos} {league.seasonAwards.defPOTY?.name} ({league.seasonAwards.defPOTY?.teamAbbr})
                    </div>
                    <div className="opacity-75 mt-0.5">{league.seasonAwards.defPOTY?.stats}</div>
                  </div>
                  <div className="p-3 rounded bg-black/20 border border-white/10">
                    <div className="text-[10px] uppercase text-[#00ffcc] font-bold">Freshman of the Year</div>
                    <div className="font-bold text-sm mt-1">
                      {league.seasonAwards.topFreshman?.pos} {league.seasonAwards.topFreshman?.name} ({league.seasonAwards.topFreshman?.teamAbbr})
                    </div>
                    <div className="opacity-75 mt-0.5">{league.seasonAwards.topFreshman?.stats}</div>
                  </div>
                  <div className="p-3 rounded bg-black/20 border border-white/10">
                    <div className="text-[10px] uppercase text-[#5994DE] font-bold">Coach of the Year</div>
                    <div className="font-bold text-sm mt-1">
                      {league.seasonAwards.coachOfYear?.name} ({league.seasonAwards.coachOfYear?.teamAbbr})
                    </div>
                    <div className="opacity-75 mt-0.5">Record: {league.seasonAwards.coachOfYear?.record}</div>
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-[#bcdff0] mb-1.5">1st Team All-Americans</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {league.seasonAwards.allAmericans
                      .filter((a) => a.team === 1)
                      .map((a, i) => (
                        <div key={i} className="p-1.5 rounded bg-black/15 flex justify-between">
                          <span>
                            <strong>{a.pos}</strong> {a.name} [{a.year}] ({a.teamAbbr})
                          </span>
                          <span className="font-mono">{a.ovr}</span>
                        </div>
                      ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-[#bcdff0] mb-1.5">NFL Mock Draft (Top Picks)</h3>
                  <div className="space-y-1">
                    {league.seasonAwards.mockDraft.slice(0, 32).map((d, i) => (
                      <div key={i} className="p-1.5 rounded bg-black/15 flex justify-between">
                        <span>
                          Rd {d.round} Pk {d.pick} • <strong>{d.nflTeam}</strong>: {d.pos} {d.name} ({d.teamAbbr})
                        </span>
                        <span className="font-mono">{d.ovr} Ovr</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="opacity-70 italic">Post-season awards are decided after the National Championship (Week 15).</div>
            )
          )}

          {type === 'POSTSEASON_WATCH' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-[#bcdff0] mb-1.5">Projected Conference Championship Matchups</h3>
                <div className="space-y-1">
                  {league.conferences
                    .filter((c) => c.confName !== 'Independent' && c.confTeams.length >= 6)
                    .map((c) => {
                      const sorted = getSortedConferenceTeams(league, c);
                      return (
                        <div key={c.confName} className="p-2 rounded bg-black/15 flex justify-between">
                          <span className="font-bold">{c.confName}</span>
                          <span>
                            #{sorted[1]?.rankTeamPollScore} {sorted[1]?.abbr} ({sorted[1]?.confWins}-{sorted[1]?.confLosses}) vs #{sorted[0]?.rankTeamPollScore} {sorted[0]?.abbr} ({sorted[0]?.confWins}-{sorted[0]?.confLosses})
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
              <div>
                <h3 className="font-bold text-[#bcdff0] mb-1.5">Projected CFP Top 4</h3>
                {league.teamOrder.slice(0, 4).map((abbr, i) => {
                  const t = league.teams[abbr];
                  return (
                    <div key={abbr} className="p-2 rounded bg-black/15 flex justify-between mb-1">
                      <span>
                        #{i + 1} {t.name} ({t.conference})
                      </span>
                      <span className="font-bold">
                        {t.wins}-{t.losses}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {type === 'INCOMING_CLASS' && (() => {
            const classYear = league.phase === 'RECRUITING' ? league.year : league.year + 1;
            const incoming = ensureUpcomingFreshmanClass(league);
            const filtered = incoming.filter(
              (r) => classPosFilter === 'ALL' || r.player.position === classPosFilter
            );
            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="opacity-75 text-[11px]">
                    {incoming.length} incoming freshman prospects • Click any prospect to inspect or edit
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => {
                        exportFreshmanClassCSV(incoming, classYear);
                        setMsg(`Exported ${incoming.length} prospects to CSV.`);
                      }}
                      className="px-2.5 py-1 rounded bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold text-[11px] cursor-pointer"
                    >
                      Export CSV
                    </button>
                    <button
                      onClick={() => {
                        exportFreshmanClassJSON(incoming, classYear);
                        setMsg(`Exported ${incoming.length} prospects to JSON.`);
                      }}
                      className="px-2.5 py-1 rounded bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold text-[11px] cursor-pointer"
                    >
                      Export JSON
                    </button>
                    <button
                      onClick={() => classImportRef.current?.click()}
                      className="px-2.5 py-1 rounded bg-[#5994DE] hover:bg-[#4a78ec] text-white font-bold text-[11px] cursor-pointer"
                    >
                      Import Class
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setClassPosFilter('ALL')}
                    className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      classPosFilter === 'ALL' ? 'bg-[#5994DE] text-white' : 'bg-black/25 hover:bg-black/35'
                    }`}
                  >
                    ALL ({incoming.length})
                  </button>
                  {POSITION_LIST.map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setClassPosFilter(pos)}
                      className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                        classPosFilter === pos ? 'bg-[#5994DE] text-white' : 'bg-black/25 hover:bg-black/35'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-white/10 rounded bg-black/15 border border-white/10 max-h-[48vh] overflow-y-auto">
                  {filtered.map((rec, idx) => {
                    const p = rec.player;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedProspect(p)}
                        className="w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
                      >
                        <div>
                          <div className="font-bold flex items-center gap-1.5">
                            <span className="opacity-50 font-mono text-[10px]">#{idx + 1}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#607d8b] text-white text-[10px]">
                              {p.position}
                            </span>
                            <span>{p.name}</span>
                            <span className="text-amber-400 text-[11px]">
                              {p.recruitRating === 0 ? 'WO' : `${p.recruitRating}★`}
                            </span>
                          </div>
                          <div className="opacity-70 text-[11px] mt-0.5">
                            {getHeightStr(p.height)}, {p.weight} lbs • {STATES[p.homeState] || 'TX'} • Pot:{' '}
                            {getLetterGrade(p.ratPot)} • IQ: {getLetterGrade(p.ratFootIQ)} • Est. Cost: ${rec.cost}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold font-mono text-[#00ffcc]">{p.ratOvr}</div>
                          <div className="text-[10px] opacity-60">Ovr</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <input
                  ref={classImportRef}
                  type="file"
                  accept=".csv,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const imported = parseFreshmanClassImport(
                          String(reader.result || ''),
                          userTeam.teamPrestige,
                          userTeam.location
                        );
                        const count = replaceUpcomingFreshmanClass(league, imported);
                        setMsg(`Imported ${count} incoming freshman prospects!`);
                        onUpdate();
                      } catch (err) {
                        setMsg(err instanceof Error ? err.message : 'Failed to import freshman class.');
                      }
                    };
                    reader.readAsText(file);
                  }}
                />
              </div>
            );
          })()}

          {type === 'LEAGUE_HISTORY' && (
            league.leagueHistory.length === 0 ? (
              <div className="opacity-70 italic">No completed seasons yet.</div>
            ) : (
              league.leagueHistory.map((h, i) => (
                <div key={i} className="p-2 rounded bg-black/15">{h}</div>
              ))
            )
          )}

          {type === 'POLL_HISTORY' && (
            league.pollHistory.length === 0 ? (
              <div className="opacity-70 italic">No completed seasons yet.</div>
            ) : (
              league.pollHistory.map((entry) => (
                <div key={entry.year} className="p-2.5 rounded bg-black/15 space-y-1">
                  <div className="font-bold text-[#bcdff0]">{entry.year} Final Top 25</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {entry.top25.map((row, idx) => (
                      <div key={idx}>{row}</div>
                    ))}
                  </div>
                </div>
              ))
            )
          )}

          {type === 'TEAM_HISTORY' && (
            inspectTeam.teamHistory.length === 0 ? (
              <div className="opacity-70 italic">No season history recorded for {inspectTeam.name} yet.</div>
            ) : (
              inspectTeam.teamHistory.map((h, i) => (
                <div key={i} className="p-2 rounded bg-black/15">{h}</div>
              ))
            )
          )}

          {(type === 'LEAGUE_RECORDS' || type === 'TEAM_RECORDS') && (
            <div className="space-y-1">
              {Object.entries(type === 'LEAGUE_RECORDS' ? league.leagueRecords : inspectTeam.teamRecords).map(([k, r]) => (
                <div key={k} className="p-2 rounded bg-black/15 flex justify-between">
                  <span className="font-semibold">{k}</span>
                  <span>
                    {r ? (
                      <>
                        <strong className="text-[#bcdff0]">{r.number}</strong> — {r.holder} ({r.year})
                      </>
                    ) : (
                      <span className="opacity-50">Unclaimed</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}

          {type === 'COACH_DB' && (
            <div className="space-y-1">
              {[...Object.values(league.teams)]
                .sort((a, b) => getCoachCareerScore(b.coach) - getCoachCareerScore(a.coach))
                .slice(0, 50)
                .map((t, i) => (
                  <div key={t.abbr} className="p-2 rounded bg-black/15 flex justify-between items-center">
                    <div>
                      <span className="font-bold">
                        #{i + 1} {t.coach.name}
                      </span>{' '}
                      <span className="opacity-75">
                        ({t.abbr} • Age {t.coach.age} • Ovr {t.coach.ratOvr} • {getCoachStatusLabel(t.coach, t.teamPrestige)})
                      </span>
                    </div>
                    <div className="font-mono">
                      {t.coach.wins + t.coach.teamWins}-{t.coach.losses + t.coach.teamLosses} • {t.coach.natchamp} NC • {t.coach.confchamp} CC
                    </div>
                  </div>
                ))}
            </div>
          )}

          {type === 'HOF' && (
            league.leagueHoF.length === 0 ? (
              <div className="opacity-70 italic">No players have been inducted into the Hall of Fame yet.</div>
            ) : (
              league.leagueHoF.map((h, i) => (
                <div key={i} className="p-2 rounded bg-black/15">{h}</div>
              ))
            )
          )}

          {type === 'SAVE' && (
            <div className="space-y-1.5">
              {saveSlots.map((slot) => (
                <div
                  key={slot.slot}
                  className="w-full p-2 rounded border border-white/10 hover:border-[#5994DE] bg-black/15 flex justify-between items-center gap-2"
                >
                  <button
                    disabled={savingSlot !== null}
                    onClick={() => handleSaveSlot(slot.slot)}
                    className="flex-1 text-left flex justify-between items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <div>
                      <div>
                        <strong>Slot {slot.slot + 1}:</strong> {slot.label}
                      </div>
                      {!slot.empty && (slot.savedAt || slot.sizeKB) && (
                        <div className="text-[10px] opacity-65 mt-0.5">
                          {slot.coachName ? `HC ${slot.coachName} • ` : ''}
                          {slot.sizeKB ? `${slot.sizeKB} KB • ` : ''}
                          {slot.savedAt ? new Date(slot.savedAt).toLocaleString() : ''}
                        </div>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded bg-[#5994DE] text-white text-[10px] font-bold shrink-0">
                      {savingSlot === slot.slot ? 'Saving...' : slot.empty ? 'Save' : 'Overwrite'}
                    </span>
                  </button>
                  {!slot.empty && (
                    <button
                      disabled={savingSlot !== null}
                      onClick={() => handleDeleteSlot(slot.slot)}
                      title={`Delete Slot ${slot.slot + 1}`}
                      className="p-1.5 rounded bg-[#f14e4e]/20 hover:bg-[#f14e4e] text-[#f14e4e] hover:text-white cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {type === 'SETTINGS' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  ['showPopups', 'Weekly Game Popups'],
                  ['fullGameLog', 'Full Play-by-Play Logging'],
                  ['showPotential', 'Show Peak Potential Rating'],
                  ['enableTV', 'Conference TV Contracts'],
                  ['expPlayoffs', 'Expanded Playoffs'],
                  ['neverRetire', 'Coaches Never Retire'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 p-2 rounded bg-black/15 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean((league as unknown as Record<string, unknown>)[key])}
                      onChange={(e) => {
                        (league as unknown as Record<string, unknown>)[key] = e.target.checked;
                        onUpdate();
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="p-3 rounded bg-black/15 space-y-2 border border-white/10">
                <div className="font-bold text-[#bcdff0]">In-Game Editor ({inspectTeam.abbr})</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={teamNameEdit}
                    onChange={(e) => setTeamNameEdit(e.target.value)}
                    placeholder="Team Name"
                    className={`px-2 py-1.5 rounded border ${inputClass}`}
                  />
                  <input
                    value={confNameEdit}
                    onChange={(e) => setConfNameEdit(e.target.value)}
                    placeholder="Conference Name"
                    className={`px-2 py-1.5 rounded border ${inputClass}`}
                  />
                  <input
                    value={coachNameEdit}
                    onChange={(e) => setCoachNameEdit(e.target.value)}
                    placeholder="Coach Name"
                    className={`px-2 py-1.5 rounded border ${inputClass}`}
                  />
                </div>
                <button
                  onClick={handleApplyEdits}
                  className="px-3 py-1.5 rounded bg-[#5994DE] text-white font-bold cursor-pointer"
                >
                  Save Edits
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => exportLeagueJSON(league)}
                  className="px-3 py-2 rounded bg-[#607d8b] text-white font-bold cursor-pointer"
                >
                  Export Save (.json)
                </button>
                <button
                  onClick={() => rosterInputRef.current?.click()}
                  className="px-3 py-2 rounded bg-[#607d8b] text-white font-bold cursor-pointer"
                >
                  Import Roster CSV
                </button>
                <button
                  onClick={() => coachInputRef.current?.click()}
                  className="px-3 py-2 rounded bg-[#607d8b] text-white font-bold cursor-pointer"
                >
                  Import Coaches CSV
                </button>
                {league.currentWeek === 0 && !league.enableUnivProRel && (
                  <button
                    onClick={() => {
                      applyUniversalProRel(league);
                      setMsg('Universal 10-Tier Promotion/Relegation enabled!');
                      onUpdate();
                    }}
                    className="px-3 py-2 rounded bg-purple-600 text-white font-bold cursor-pointer"
                  >
                    Enable Universal Pro/Rel
                  </button>
                )}
                <button
                  onClick={onReturnHome}
                  className="px-3 py-2 rounded bg-[#f14e4e] text-white font-bold cursor-pointer ml-auto"
                >
                  Return to Main Menu
                </button>
              </div>

              <input
                ref={rosterInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => {
                    const count = importCustomRosterCSV(league, String(r.result || ''));
                    setMsg(`Imported ${count} players from custom roster CSV.`);
                    onUpdate();
                  };
                  r.readAsText(file);
                }}
              />
              <input
                ref={coachInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => {
                    const count = importCustomCoachesCSV(league, String(r.result || ''));
                    setMsg(`Imported ${count} coaches from custom coaches CSV.`);
                    onUpdate();
                  };
                  r.readAsText(file);
                }}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end mt-4 pt-2 border-t border-white/10">
          <button onClick={onClose} className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer">
            Close
          </button>
        </div>
      </div>
      {selectedProspect && (
        <PlayerModal
          player={selectedProspect}
          teamName="Incoming Freshman"
          hcTalent={userTeam.coach.ratTalent}
          showPotential={league.showPotential}
          darkTheme={darkTheme}
          onSave={() => {
            if (league.upcomingFreshmanClass) {
              league.upcomingFreshmanClass.sort((a, b) => b.player.ratOvr - a.player.ratOvr);
            }
            onUpdate();
          }}
          onClose={() => setSelectedProspect(null)}
        />
      )}
    </div>
  );
};
