import React, { useMemo, useRef, useState } from 'react';
import { Check, Save, Sparkles, UserPlus, ArrowRight } from 'lucide-react';
import { STATES } from '../engine/data';
import {
  autoRecruitRemaining,
  ensureUpcomingFreshmanClass,
  finishRecruitingAndStartSeason,
  replaceUpcomingFreshmanClass,
  signRecruit,
} from '../engine/leagueSim';
import { getLetterGrade, POSITION_ATTR_LABELS, POSITION_LIST, POSITION_MIN_COUNTS } from '../engine/players';
import {
  exportFreshmanClassCSV,
  exportFreshmanClassJSON,
  parseFreshmanClassImport,
} from '../engine/storage';
import { League, Position } from '../engine/types';
import { MenuDialogModal } from './LeagueModals';

interface RecruitingScreenProps {
  league: League;
  darkTheme: boolean;
  onUpdate: () => void;
  onReturnHome: () => void;
}

export const RecruitingScreen: React.FC<RecruitingScreenProps> = ({
  league,
  darkTheme,
  onUpdate,
  onReturnHome,
}) => {
  const userTeam = league.teams[league.userTeamAbbr];
  const [posFilter, setPosFilter] = useState<'ALL' | 'TRANSFERS' | Position>('ALL');
  const [affordableOnly, setAffordableOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const classImportRef = useRef<HTMLInputElement>(null);

  const posCounts = useMemo(() => {
    const map: Record<Position, number> = {
      QB: 0, RB: 0, WR: 0, TE: 0, OL: 0, K: 0, DL: 0, LB: 0, CB: 0, S: 0,
    };
    for (const p of userTeam.roster) {
      map[p.position] = (map[p.position] || 0) + 1;
    }
    return map;
  }, [userTeam.roster]);

  const filteredPool = useMemo(() => {
    return league.recruitingPool.filter((r) => {
      if (r.signedBy) return false;
      if (posFilter === 'TRANSFERS' && !r.isTransfer) return false;
      if (posFilter !== 'ALL' && posFilter !== 'TRANSFERS' && r.player.position !== posFilter) return false;
      if (affordableOnly && r.cost > league.recruitingBudget) return false;
      return true;
    });
  }, [league.recruitingPool, league.recruitingBudget, posFilter, affordableOnly]);

  const handleSign = (playerId: string) => {
    const res = signRecruit(league, playerId);
    setToast(res.message);
    onUpdate();
  };

  const handleAutoRecruit = () => {
    const count = autoRecruitRemaining(league);
    setToast(`Auto-Recruit signed ${count} prospect${count === 1 ? '' : 's'}!`);
    onUpdate();
  };

  const handleFinish = () => {
    finishRecruitingAndStartSeason(league);
    onUpdate();
  };

  const bgClass = darkTheme ? 'bg-[#212121] text-white' : 'bg-[#f2f4f7] text-gray-900';
  const panelClass = darkTheme ? 'bg-[#2b2b2b] border-[#3d3d3d]' : 'bg-white border-gray-300 shadow-sm';

  return (
    <div className={`min-h-screen flex flex-col ${bgClass}`}>
      {/* Header */}
      <header className="bg-[#262222] text-white px-4 py-3 border-b border-[#3d3d3d] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#bcdff0] font-semibold">
            {league.year} Offseason Recruiting
          </div>
          <h1 className="text-lg font-bold">
            {userTeam.name} • Roster {userTeam.roster.length}/70
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded bg-[#1d2c58] border border-[#5994DE] text-right">
            <div className="text-[10px] uppercase text-[#bcdff0]">Recruiting Budget</div>
            <div className="text-base font-bold text-[#00ffcc]">${league.recruitingBudget}</div>
          </div>
          <button
            onClick={() => setShowSaveModal(true)}
            className="px-3 py-2 rounded text-xs font-bold bg-[#383838] hover:bg-[#4a4a4a] text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={handleAutoRecruit}
            className="px-3 py-2 rounded text-xs font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-Recruit
          </button>
          <button
            onClick={handleFinish}
            className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white flex items-center gap-1.5 cursor-pointer"
          >
            Finish & Start {league.year + 1} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {toast && (
        <div className="mx-4 mt-3 px-3 py-2 rounded bg-[#5994DE]/20 border border-[#5994DE] text-xs flex justify-between items-center">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="font-bold underline ml-3 cursor-pointer">
            OK
          </button>
        </div>
      )}

      <div className="p-4 grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1">
        {/* Left Sidebar: Team Needs & Signed Class */}
        <div className="space-y-4">
          <div className={`rounded-lg border p-3 ${panelClass}`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
              Positional Needs (Roster / Min)
            </h2>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {POSITION_LIST.map((pos) => {
                const cur = posCounts[pos];
                const min = POSITION_MIN_COUNTS[pos];
                const needMore = cur < min;
                return (
                  <button
                    key={pos}
                    onClick={() => setPosFilter(pos)}
                    className={`px-2.5 py-1.5 rounded border flex justify-between items-center cursor-pointer ${
                      posFilter === pos
                        ? 'border-[#5994DE] bg-[#5994DE]/20 font-bold'
                        : 'border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <span>{pos}</span>
                    <span className={needMore ? 'text-[#f14e4e] font-bold' : 'text-[#00ffcc]'}>
                      {cur}/{min}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${panelClass}`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#bcdff0] mb-2">
              Signed Class ({league.recruitedPlayers.length})
            </h2>
            <div className="max-h-48 overflow-y-auto space-y-1 text-xs">
              {league.recruitedPlayers.length === 0 ? (
                <div className="opacity-60 italic">No recruits signed yet.</div>
              ) : (
                league.recruitedPlayers.map((p) => (
                  <div key={p.id} className="flex justify-between py-1 border-b border-white/10">
                    <span>
                      <span className="font-bold text-[#5994DE]">{p.position}</span> {p.name} ({p.recruitRating}★)
                    </span>
                    <span className="font-mono font-bold">{p.ratOvr} Ovr</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {league.graduatingSummary.length > 0 && (
            <div className={`rounded-lg border p-3 ${panelClass}`}>
              <h2 className="text-xs font-bold uppercase tracking-wider opacity-75 mb-2">
                Departing Seniors ({league.graduatingSummary.length})
              </h2>
              <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] opacity-80">
                {league.graduatingSummary.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Main Pool */}
        <div className={`lg:col-span-3 rounded-lg border p-3 flex flex-col ${panelClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setPosFilter('ALL')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  posFilter === 'ALL' ? 'bg-[#5994DE] text-white' : 'bg-black/20 hover:bg-black/30'
                }`}
              >
                All ({league.recruitingPool.filter((r) => !r.signedBy).length})
              </button>
              <button
                onClick={() => setPosFilter('TRANSFERS')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  posFilter === 'TRANSFERS' ? 'bg-[#5994DE] text-white' : 'bg-black/20 hover:bg-black/30'
                }`}
              >
                Transfers ({league.recruitingPool.filter((r) => !r.signedBy && r.isTransfer).length})
              </button>
              {POSITION_LIST.map((pos) => (
                <button
                  key={pos}
                  onClick={() => setPosFilter(pos)}
                  className={`px-2 py-1 rounded text-xs font-bold cursor-pointer ${
                    posFilter === pos ? 'bg-[#5994DE] text-white' : 'bg-black/20 hover:bg-black/30'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  const fresh = league.recruitingPool.filter((r) => !r.isTransfer);
                  const source = fresh.length > 0 ? fresh : ensureUpcomingFreshmanClass(league);
                  exportFreshmanClassCSV(source, league.year);
                  setToast(`Exported ${source.length} incoming freshman prospects to CSV.`);
                }}
                className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white cursor-pointer"
              >
                Export CSV
              </button>
              <button
                onClick={() => {
                  const fresh = league.recruitingPool.filter((r) => !r.isTransfer);
                  const source = fresh.length > 0 ? fresh : ensureUpcomingFreshmanClass(league);
                  exportFreshmanClassJSON(source, league.year);
                  setToast(`Exported ${source.length} incoming freshman prospects to JSON.`);
                }}
                className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#607d8b] hover:bg-[#546e7a] text-white cursor-pointer"
              >
                Export JSON
              </button>
              <button
                onClick={() => classImportRef.current?.click()}
                className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white cursor-pointer"
              >
                Import Class
              </button>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={affordableOnly}
                  onChange={(e) => setAffordableOnly(e.target.checked)}
                />
                Affordable Only
              </label>
            </div>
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
                  setToast(`Imported ${count} incoming freshman prospects into the recruiting class!`);
                  onUpdate();
                } catch (err) {
                  setToast(err instanceof Error ? err.message : 'Failed to import freshman class.');
                }
              };
              reader.readAsText(file);
            }}
          />

          <div className="overflow-y-auto flex-1 max-h-[70vh] divide-y divide-white/10">
            {filteredPool.slice(0, 80).map((rec) => {
              const p = rec.player;
              const labels = POSITION_ATTR_LABELS[p.position];
              const canAfford = league.recruitingBudget >= rec.cost && userTeam.roster.length < 70;
              return (
                <div key={p.id} className="py-2.5 px-2 flex flex-wrap items-center justify-between gap-3 hover:bg-white/5">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#607d8b] text-white text-[10px] font-bold">
                        {p.position}
                      </span>
                      <span className="font-bold text-sm">{p.name}</span>
                      <span className="text-amber-400 text-xs font-bold">
                        {'★'.repeat(Math.max(1, p.recruitRating))}
                      </span>
                      {rec.isTransfer && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-600/30 text-purple-200 text-[10px] font-semibold">
                          {rec.isGradTransfer ? 'Grad Transfer' : 'Transfer'} ({rec.previousTeam})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] opacity-75">
                      Ovr: <strong className="text-[#bcdff0]">{p.ratOvr}</strong> • Pot: {getLetterGrade(p.ratPot)} • State:{' '}
                      {STATES[p.homeState] || 'TX'} • {labels[0]}: {getLetterGrade(p.attr1)}, {labels[1]}:{' '}
                      {getLetterGrade(p.attr2)}, {labels[2]}: {getLetterGrade(p.attr3)}
                    </div>
                  </div>
                  <button
                    disabled={!canAfford}
                    onClick={() => handleSign(p.id)}
                    className={`px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                      canAfford
                        ? 'bg-[#5994DE] hover:bg-[#4a78ec] text-white'
                        : 'bg-black/20 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    {canAfford ? <UserPlus className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                    Sign (${rec.cost})
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showSaveModal && (
        <MenuDialogModal
          type="SAVE"
          league={league}
          inspectTeamAbbr={league.userTeamAbbr}
          darkTheme={darkTheme}
          onUpdate={onUpdate}
          onClose={() => setShowSaveModal(false)}
          onReturnHome={onReturnHome}
        />
      )}
    </div>
  );
};
