import React, { useMemo, useState } from 'react';
import { AssistantCoach, CoachingRole, League, Team } from '../engine/types';
import {
  COACHING_ROLES,
  COACHING_ROLE_LABELS,
  hireAssistantCoach,
  resolveCoachingStaffOffer,
} from '../engine/coachingStaff';

interface CoachingStaffModalProps {
  league: League;
  team: Team;
  darkTheme: boolean;
  onUpdate: () => void;
  onClose: () => void;
}

type StaffTab = 'STAFF' | 'HIRE' | 'OFFERS' | 'TREE' | 'NEWS';

const scoreTone = (value: number) =>
  value >= 85 ? 'text-[#00ffcc]' : value >= 75 ? 'text-[#bcdff0]' : value < 60 ? 'text-[#f14e4e]' : 'text-white';

const RatingLine: React.FC<{ label: string; value: number; darkTheme: boolean }> = ({ label, value, darkTheme }) => (
  <div className="flex items-center gap-2 text-[10px]">
    <span className={`w-16 ${darkTheme ? 'text-gray-400' : 'text-gray-500'}`}>{label}</span>
    <div className={`h-1.5 flex-1 rounded-full overflow-hidden ${darkTheme ? 'bg-[#171717]' : 'bg-gray-200'}`}>
      <div className="h-full rounded-full bg-[#5994DE]" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
    <span className={`w-6 text-right font-mono font-bold ${scoreTone(value)}`}>{value}</span>
  </div>
);

export const CoachingStaffModal: React.FC<CoachingStaffModalProps> = ({
  league,
  team,
  darkTheme,
  onUpdate,
  onClose,
}) => {
  const [tab, setTab] = useState<StaffTab>('STAFF');
  const [selectedRole, setSelectedRole] = useState<CoachingRole>('OC');
  const [message, setMessage] = useState('');
  const canManage = team.userControlled && team.abbr === league.userTeamAbbr;
  const panelClass = darkTheme ? 'bg-[#2b2b2b] border-[#444] text-white' : 'bg-white border-gray-300 text-gray-900';
  const inputClass = darkTheme ? 'bg-[#1e1e1e] border-[#555] text-white' : 'bg-gray-50 border-gray-300 text-gray-900';
  const selectedCoach = team.coachingStaff?.[selectedRole];
  const available = useMemo(
    () => league.coachingStaffFreeAgents.filter((coach) => coach.role === selectedRole).sort((a, b) => b.overall - a.overall),
    [league.coachingStaffFreeAgents, selectedRole],
  );

  const setStaffTab = (next: StaffTab) => {
    setMessage('');
    setTab(next);
  };

  const handleHire = (coach: AssistantCoach) => {
    const result = hireAssistantCoach(league, selectedRole, coach.id);
    setMessage(result.message);
    if (result.ok) {
      onUpdate();
      setTab('STAFF');
    }
  };

  const handleOffer = (offerId: string, accept: boolean) => {
    const result = resolveCoachingStaffOffer(league, offerId, accept);
    setMessage(result.message);
    onUpdate();
  };

  const staffCount = COACHING_ROLES.filter((role) => team.coachingStaff?.[role]).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className={`w-full max-w-3xl rounded-lg border max-h-[90vh] flex flex-col overflow-hidden ${panelClass}`}>
        <div className="px-4 pt-4 pb-3 border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-[#bcdff0]">{league.year} • Staff Directory</div>
              <h2 className="text-lg font-bold">{team.name} Coaching Staff</h2>
              <div className="text-[11px] opacity-70">{staffCount}/9 positions filled • Head Coach: {team.coach.name}</div>
            </div>
            <button onClick={onClose} className="text-xs font-bold px-2.5 py-1 rounded bg-white/10 cursor-pointer">✕</button>
          </div>
          <div className="grid grid-cols-5 gap-1 mt-3">
            {([
              ['STAFF', 'Staff'],
              ['HIRE', 'Hire'],
              ['OFFERS', `Offers${league.coachingStaffOffers.length ? ` (${league.coachingStaffOffers.length})` : ''}`],
              ['TREE', 'Tree'],
              ['NEWS', 'News'],
            ] as [StaffTab, string][]).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setStaffTab(id)}
                className={`py-2 rounded text-[10px] sm:text-[11px] font-bold uppercase cursor-pointer ${
                  tab === id ? 'bg-[#5994DE] text-white' : darkTheme ? 'bg-[#383838] text-gray-200' : 'bg-gray-100 text-gray-700 border border-gray-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {message && <div className="mx-4 mt-3 px-3 py-2 rounded text-[11px] bg-[#5994DE]/15 border border-[#5994DE]/60">{message}</div>}

        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          {tab === 'STAFF' && (
            <>
              {!canManage && <div className="text-[11px] rounded bg-black/15 border border-white/10 p-2 opacity-80">Viewing another program. Staff management is available at your current school.</div>}
              <div className="rounded border border-white/10 overflow-hidden">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 px-3 py-2 bg-black/20 text-[10px] uppercase tracking-wider font-bold opacity-70">
                  <span>Position / Coach</span><span>OVR</span><span>Contract</span>
                </div>
                {COACHING_ROLES.map((role) => {
                  const coach = team.coachingStaff?.[role];
                  return (
                    <div key={role} className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 items-center px-3 py-2.5 border-t border-white/10 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#bcdff0]">{COACHING_ROLE_LABELS[role]}</div>
                        <div className="truncate">{coach?.name || 'Position Vacant'} <span className="opacity-60">{coach ? `• Age ${coach.age}` : ''}</span></div>
                        {coach && <div className="text-[10px] opacity-65 mt-0.5">Off {coach.offense} • Def {coach.defense} • Dev {coach.development} • Rec {coach.recruiting} • Exp {coach.experience} yrs</div>}
                      </div>
                      <div className={`font-mono font-bold ${coach ? scoreTone(coach.overall) : 'text-[#f14e4e]'}`}>{coach?.overall ?? '—'}</div>
                      <div className="text-right">
                        <div className="font-mono">{coach ? `${Math.min(coach.contractYear + 1, coach.contractLength)}/${coach.contractLength}` : 'Open'}</div>
                        {canManage && (
                          <button onClick={() => { setSelectedRole(role); setStaffTab('HIRE'); }} className="mt-1 px-2 py-1 rounded text-[9px] font-bold bg-[#607d8b] text-white cursor-pointer">{coach ? 'REPLACE' : 'HIRE'}</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="rounded border border-white/10 bg-black/10 p-3 space-y-2">
                <div className="font-bold text-[11px] uppercase tracking-wider text-[#bcdff0]">Staff Impact</div>
                <div className="text-[10px] opacity-80">Offensive Coordinator ratings affect passing and rushing efficiency. Defensive Coordinator ratings affect pass and run defense. Position coaches improve player development during the offseason.</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                  <div className="rounded bg-black/15 p-2"><div className="opacity-60">OC Offense</div><strong>{team.coachingStaff?.OC?.offense ?? '—'}</strong></div>
                  <div className="rounded bg-black/15 p-2"><div className="opacity-60">DC Defense</div><strong>{team.coachingStaff?.DC?.defense ?? '—'}</strong></div>
                  <div className="rounded bg-black/15 p-2"><div className="opacity-60">QB Development</div><strong>{team.coachingStaff?.QB?.development ?? '—'}</strong></div>
                  <div className="rounded bg-black/15 p-2"><div className="opacity-60">DB Development</div><strong>{team.coachingStaff?.DB?.development ?? '—'}</strong></div>
                </div>
              </div>
            </>
          )}

          {tab === 'HIRE' && (
            <>
              {!canManage && <div className="text-[11px] rounded bg-black/15 border border-white/10 p-2">You can only hire staff for your current program.</div>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">Available Coaches</div>
                  <div className="text-[10px] opacity-65">Select a coach to fill or replace this position.</div>
                </div>
                <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value as CoachingRole)} className={`rounded border px-2 py-1.5 text-[11px] ${inputClass}`}>
                  {COACHING_ROLES.map((role) => <option key={role} value={role}>{COACHING_ROLE_LABELS[role]}</option>)}
                </select>
              </div>
              <div className="rounded border border-white/10 p-3 bg-black/15 text-[11px] flex items-center justify-between gap-3">
                <div><div className="font-bold text-[#bcdff0]">Current: {selectedCoach?.name || 'Position Vacant'}</div><div className="opacity-65">{selectedCoach ? `Overall ${selectedCoach.overall} • Development ${selectedCoach.development}` : 'No coach assigned'}</div></div>
                <span className="font-mono font-bold">{selectedRole}</span>
              </div>
              {available.length === 0 ? (
                <div className="text-xs opacity-70 italic py-4 text-center">No coaches currently available for this position.</div>
              ) : (
                <div className="space-y-2">
                  {available.slice(0, 40).map((coach) => (
                    <div key={coach.id} className="rounded border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center gap-3 bg-black/10">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-[#bcdff0]">{coach.name}</span><span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10">{coach.experience} yrs exp</span></div>
                        <div className="text-[10px] opacity-65 mt-0.5">Age {coach.age} • Potential {coach.potential} • {coach.loyalty} Loyalty</div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-3 gap-y-1 mt-2">
                          <RatingLine label="Overall" value={coach.overall} darkTheme={darkTheme} />
                          <RatingLine label="Offense" value={coach.offense} darkTheme={darkTheme} />
                          <RatingLine label="Defense" value={coach.defense} darkTheme={darkTheme} />
                          <RatingLine label="Development" value={coach.development} darkTheme={darkTheme} />
                          <RatingLine label="Recruiting" value={coach.recruiting} darkTheme={darkTheme} />
                        </div>
                      </div>
                      <button disabled={!canManage} onClick={() => handleHire(coach)} className="px-3 py-2 rounded text-[10px] font-bold bg-[#5994DE] text-white disabled:opacity-40 cursor-pointer">HIRE</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'OFFERS' && (
            !canManage ? (
              <div className="rounded border border-white/10 bg-black/10 p-5 text-center"><div className="font-bold text-sm">Staff Offers Unavailable</div><div className="text-[11px] opacity-65 mt-1">Offers are shown only for your current program.</div></div>
            ) : league.coachingStaffOffers.length === 0 ? (
              <div className="rounded border border-white/10 bg-black/10 p-5 text-center"><div className="font-bold text-sm">No Staff Offers</div><div className="text-[11px] opacity-65 mt-1">Other programs may approach your coordinators and position coaches after future seasons.</div></div>
            ) : (
              <div className="space-y-2">
                {league.coachingStaffOffers.map((offer) => (
                  <div key={offer.id} className="rounded border border-white/10 p-3 bg-black/10 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[#bcdff0]">{offer.coachName} <span className="text-[10px] opacity-70">({offer.role})</span></div>
                      <div className="text-[11px] mt-0.5">Offer from <strong>{offer.targetTeamName}</strong> ({offer.targetTeamAbbr})</div>
                      <div className="text-[10px] opacity-65">Overall {offer.overall} • {offer.contractLength}-year offer • Leaving {offer.fromTeamName}</div>
                    </div>
                    {canManage && <div className="flex gap-2"><button onClick={() => handleOffer(offer.id, false)} className="px-3 py-2 rounded text-[10px] font-bold bg-[#607d8b] text-white cursor-pointer">DECLINE</button><button onClick={() => handleOffer(offer.id, true)} className="px-3 py-2 rounded text-[10px] font-bold bg-[#5994DE] text-white cursor-pointer">ACCEPT</button></div>}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'TREE' && (
            league.coachingTree.length === 0 ? (
              <div className="rounded border border-white/10 bg-black/10 p-5 text-center"><div className="font-bold text-sm">No Coaching Tree History Yet</div><div className="text-[11px] opacity-65 mt-1">When a coordinator or position coach earns a head coaching job, their promotion and mentor will be recorded here.</div></div>
            ) : (
              <div className="space-y-2">
                {league.coachingTree.map((entry) => (
                  <div key={entry.id} className="rounded border border-white/10 p-3 bg-black/10">
                    <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-bold text-[#bcdff0]">{entry.coachName}</div><div className="text-[10px] font-mono opacity-70">{entry.year}</div></div>
                    <div className="text-[11px] mt-1">Promoted from {COACHING_ROLE_LABELS[entry.formerRole]} at {entry.formerTeamName} to Head Coach at <strong>{entry.headCoachTeamName}</strong>.</div>
                    <div className="text-[10px] opacity-65 mt-1">Mentor: {entry.mentorCoachName} • Coaching tree: {entry.coachingTreeRoot}</div>
                    <div className="text-[10px] opacity-65 mt-1">Head coaching record: {entry.headCoachWins}-{entry.headCoachLosses}</div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'NEWS' && (
            league.coachingStaffNews.length === 0 ? (
              <div className="text-xs opacity-70 italic py-5 text-center">No coaching staff news has been recorded.</div>
            ) : (
              <div className="space-y-1.5">
                {league.coachingStaffNews.slice(0, 40).map((line, index) => <div key={`${index}-${line}`} className="rounded border border-white/10 bg-black/10 px-3 py-2 text-[11px]">{line}</div>)}
              </div>
            )
          )}
        </div>

        <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="text-[10px] opacity-60">Assistant coaches are saved with the league.</div>
          <button onClick={onClose} className="px-4 py-2 rounded text-[11px] font-bold bg-[#5994DE] text-white cursor-pointer">CLOSE</button>
        </div>
      </div>
    </div>
  );
};
