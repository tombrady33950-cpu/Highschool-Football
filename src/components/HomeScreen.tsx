import React, { useRef, useState } from 'react';
import { BookOpen, FileUp, FolderOpen, Info, Link2, Play, Sparkles, Sun, Moon, Trash2, Upload } from 'lucide-react';
import {
  normalizeUniverseUrl,
  parseCustomUniverseText,
  ConferenceSeed,
  TeamSeed,
} from '../engine/data';
import {
  deleteSaveSlot,
  listSaveSlots,
  listSaveSlotsFast,
  loadLeagueFromSlot,
  unpackLeague,
} from '../engine/storage';
import { GameMode, League, PrestigeMode, SaveSlotMeta } from '../engine/types';

interface HomeScreenProps {
  darkTheme: boolean;
  onToggleTheme: () => void;
  onStartNewGame: (
    prestigeMode: PrestigeMode,
    gameMode: GameMode,
    customUniverse?: { conferences: ConferenceSeed[]; teams: TeamSeed[]; bowlNames: string[] }
  ) => void;
  onLoadLeague: (league: League) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  darkTheme,
  onToggleTheme,
  onStartNewGame,
  onLoadLeague,
}) => {
  const [showNewGameModal, setShowNewGameModal] = useState(false);
  const [showCustomUniverseModal, setShowCustomUniverseModal] = useState(false);
  const [customUniverseUrl, setCustomUniverseUrl] = useState('');
  const [customUniverseError, setCustomUniverseError] = useState<string | null>(null);
  const [fetchingUniverse, setFetchingUniverse] = useState(false);

  const [selectedPrestige, setSelectedPrestige] = useState<PrestigeMode>('DEFAULT');
  const [selectedMode, setSelectedMode] = useState<GameMode>('CAREER_NORMAL');
  const [pendingCustomUniverse, setPendingCustomUniverse] = useState<
    { conferences: ConferenceSeed[]; teams: TeamSeed[]; bowlNames: string[] } | undefined
  >(undefined);

  const [saveModalMode, setSaveModalMode] = useState<'LOAD' | 'DELETE' | null>(null);
  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>([]);
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [infoModal, setInfoModal] = useState<'MANUAL' | 'CHANGES' | 'CREDITS' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const customUniverseInputRef = useRef<HTMLInputElement>(null);
  const importSaveInputRef = useRef<HTMLInputElement>(null);

  const openSaveModal = async (mode: 'LOAD' | 'DELETE') => {
    setSaveSlots(listSaveSlotsFast());
    setSaveModalMode(mode);
    const updated = await listSaveSlots();
    setSaveSlots(updated);
  };

  const handleCustomUniverseUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseCustomUniverseText(String(reader.result || ''));
        setPendingCustomUniverse(parsed);
        setCustomUniverseError(null);
        setShowCustomUniverseModal(false);
        setShowNewGameModal(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to parse universe file.';
        setCustomUniverseError(msg);
        setStatusMsg(msg);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadCustomUniverseUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (fetchingUniverse) return;
    setCustomUniverseError(null);
    setFetchingUniverse(true);

    try {
      const normalized = normalizeUniverseUrl(customUniverseUrl);
      let universeText: string | null = null;
      let proxyError: string | null = null;

      try {
        const proxyResp = await fetch('/api/fetch-universe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: normalized }),
        });
        const data = (await proxyResp.json().catch(() => null)) as
          | { ok?: boolean; text?: string; error?: string }
          | null;
        if (proxyResp.ok && data?.ok && typeof data.text === 'string') {
          universeText = data.text;
        } else if (data?.error) {
          proxyError = data.error;
        }
      } catch {
        // Proxy unreachable; try direct CORS fetch below
      }

      if (universeText === null) {
        try {
          const directResp = await fetch(normalized);
          if (directResp.ok) {
            universeText = await directResp.text();
          } else {
            throw new Error(proxyError || `HTTP ${directResp.status} while fetching link.`);
          }
        } catch (directErr) {
          throw new Error(
            proxyError ||
              (directErr instanceof Error ? directErr.message : 'Failed to fetch Custom Universe link.')
          );
        }
      }

      const parsed = parseCustomUniverseText(universeText);
      setPendingCustomUniverse(parsed);
      setCustomUniverseError(null);
      setShowCustomUniverseModal(false);
      setShowNewGameModal(true);
    } catch (err) {
      setCustomUniverseError(err instanceof Error ? err.message : 'Failed to load universe link.');
    } finally {
      setFetchingUniverse(false);
    }
  };

  const handleImportSaveUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = unpackLeague(String(reader.result || ''));
        onLoadLeague(parsed);
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Failed to import save file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const bgClass = darkTheme ? 'bg-[#212121] text-white' : 'bg-[#f2f4f7] text-[#1a1a1a]';
  const cardClass = darkTheme ? 'bg-[#2b2b2b] border-[#3d3d3d]' : 'bg-white border-gray-300 shadow-sm';
  const btnSecondary = darkTheme
    ? 'bg-[#383838] hover:bg-[#4a4a4a] text-white border border-[#505050]'
    : 'bg-white hover:bg-gray-100 text-gray-900 border border-gray-300';

  return (
    <div className={`min-h-screen flex flex-col items-center justify-between px-4 py-6 ${bgClass}`}>
      <div className="w-full max-w-md flex flex-col items-center">
        <img
          src="/assets/main_menu_logo.png"
          alt="College Football Coach: Career Edition"
          className="w-64 max-w-full h-auto object-contain mb-4 drop-shadow-lg"
        />
        <h1 className="text-xl font-bold tracking-tight text-center text-[#bcdff0] mb-1">
          College Football Coach
        </h1>
        <p className="text-xs uppercase tracking-widest text-[#607d8b] font-semibold mb-6">
          Career Edition • 130 Teams • v1.3.16
        </p>

        {statusMsg && (
          <div className="w-full mb-4 px-3 py-2 rounded bg-[#f14e4e]/20 border border-[#f14e4e] text-xs text-center">
            {statusMsg}
            <button onClick={() => setStatusMsg(null)} className="ml-2 underline font-semibold">
              Dismiss
            </button>
          </div>
        )}

        <div className="w-full space-y-2.5">
          <button
            onClick={() => {
              setPendingCustomUniverse(undefined);
              setShowNewGameModal(true);
            }}
            className="w-full py-3 px-4 rounded font-bold text-sm uppercase tracking-wider bg-[#5994DE] hover:bg-[#4a78ec] text-white flex items-center justify-center gap-2 shadow cursor-pointer transition"
          >
            <Play className="w-4 h-4" /> New Game
          </button>

          <button
            onClick={() => {
              setCustomUniverseError(null);
              setShowCustomUniverseModal(true);
            }}
            className={`w-full py-2.5 px-4 rounded font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${btnSecondary}`}
          >
            <FileUp className="w-4 h-4 text-[#bcdff0]" /> Custom Universe (Link / File)
          </button>
          <input
            ref={customUniverseInputRef}
            type="file"
            accept=".txt,.csv"
            onChange={handleCustomUniverseUpload}
            className="hidden"
          />

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => openSaveModal('LOAD')}
              className={`py-2.5 px-2 rounded font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${btnSecondary}`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#5994DE]" /> Load
            </button>
            <button
              onClick={() => importSaveInputRef.current?.click()}
              className={`py-2.5 px-2 rounded font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${btnSecondary}`}
            >
              <Upload className="w-3.5 h-3.5 text-[#00ffcc]" /> Import
            </button>
            <button
              onClick={() => openSaveModal('DELETE')}
              className={`py-2.5 px-2 rounded font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${btnSecondary}`}
            >
              <Trash2 className="w-3.5 h-3.5 text-[#f14e4e]" /> Delete
            </button>
            <input
              ref={importSaveInputRef}
              type="file"
              accept=".json"
              onChange={handleImportSaveUpload}
              className="hidden"
            />
          </div>

          <button
            onClick={onToggleTheme}
            className={`w-full py-2.5 px-4 rounded font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition ${btnSecondary}`}
          >
            {darkTheme ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-700" />}
            {darkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          </button>

          <button
            onClick={() => setInfoModal('CHANGES')}
            className="w-full py-2.5 px-4 rounded font-semibold text-xs bg-[#f14e4e] hover:bg-[#d83e3e] text-white flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Sparkles className="w-4 h-4" /> Recent Changes
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setInfoModal('MANUAL')}
              className={`py-2.5 px-3 rounded font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${btnSecondary}`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Game Manual
            </button>
            <button
              onClick={() => setInfoModal('CREDITS')}
              className={`py-2.5 px-3 rounded font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${btnSecondary}`}
            >
              <Info className="w-3.5 h-3.5" /> Credits
            </button>
          </div>
        </div>
      </div>

      <footer className="text-center text-[11px] opacity-60 mt-6 space-y-0.5">
        <div>CFB-Coach Career Edition v1.3.16 (Web Port)</div>
        <div>© Achi Jones, 2016 | Anthony Nguyen (Antdroid), 2017–19</div>
      </footer>

      {/* Custom Universe Modal (Paste Link or Upload File) */}
      {showCustomUniverseModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-lg border p-5 ${cardClass}`}>
            <h2 className="text-lg font-bold mb-1">Load Custom Universe</h2>
            <p className="text-xs opacity-75 mb-4">
              Paste a link to a CFB Coach universe file or upload a local .txt / .csv file.
            </p>

            {customUniverseError && (
              <div className="mb-3 px-3 py-2 rounded bg-[#f14e4e]/20 border border-[#f14e4e] text-xs">
                {customUniverseError}
              </div>
            )}

            <form onSubmit={handleLoadCustomUniverseUrl} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-75 mb-1.5">
                  Paste Universe Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUniverseUrl}
                    onChange={(e) => setCustomUniverseUrl(e.target.value)}
                    placeholder="https://pastebin.com/... or https://github.com/..."
                    className={`flex-1 px-3 py-2 rounded border text-xs outline-none focus:border-[#5994DE] ${
                      darkTheme
                        ? 'bg-[#1d1d1d] border-[#505050] text-white placeholder:text-white/40'
                        : 'bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={fetchingUniverse || !customUniverseUrl.trim()}
                    className="px-3.5 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] disabled:opacity-50 text-white flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    {fetchingUniverse ? 'Loading...' : 'Load'}
                  </button>
                </div>
                <p className="text-[11px] opacity-65 mt-1.5">
                  Supports GitHub, Gist, Pastebin, Dropbox, Google Drive, GitLab, Bitbucket, or direct raw links.
                </p>
              </div>
            </form>

            <div className="my-4 flex items-center gap-3 text-[11px] opacity-50">
              <div className="h-px flex-1 bg-current" />
              <span>OR</span>
              <div className="h-px flex-1 bg-current" />
            </div>

            <button
              type="button"
              onClick={() => customUniverseInputRef.current?.click()}
              className={`w-full py-2.5 px-4 rounded font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition ${btnSecondary}`}
            >
              <FileUp className="w-4 h-4 text-[#bcdff0]" /> Upload Local File (.txt / .csv)
            </button>

            <div className="flex justify-end mt-5">
              <button
                type="button"
                onClick={() => setShowCustomUniverseModal(false)}
                className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${btnSecondary}`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Game Options Modal */}
      {showNewGameModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-lg border p-5 ${cardClass}`}>
            <h2 className="text-lg font-bold mb-1">
              {pendingCustomUniverse ? 'Start Custom Universe' : 'Start New League'}
            </h2>
            {pendingCustomUniverse && (
              <div className="mb-2 inline-block px-2 py-0.5 rounded bg-[#00ffcc]/15 border border-[#00ffcc]/40 text-[#00ffcc] text-[11px] font-semibold">
                Loaded {pendingCustomUniverse.teams.length} Teams • {pendingCustomUniverse.conferences.length} Conferences
              </div>
            )}
            <p className="text-xs opacity-75 mb-4">
              Choose your coaching career mode and starting team prestige distribution.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-75 mb-2">
                  Coaching Mode
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      id: 'CAREER_NORMAL' as GameMode,
                      title: 'Career Mode (Normal)',
                      desc: 'Start at any of the 130 schools. Contracts, firing, job offers & coach progression.',
                    },
                    {
                      id: 'CAREER_CHALLENGE' as GameMode,
                      title: 'Career Mode (Challenge)',
                      desc: 'Start humbly at a low-prestige school (≤ 55 prestige) and climb to the top.',
                    },
                    {
                      id: 'DYNASTY' as GameMode,
                      title: 'Dynasty Mode',
                      desc: 'Start with any school. Never get fired and switch teams anytime in Settings.',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMode(m.id)}
                      className={`text-left p-3 rounded border transition cursor-pointer ${
                        selectedMode === m.id
                          ? 'border-[#5994DE] bg-[#5994DE]/15'
                          : darkTheme
                            ? 'border-[#444] hover:border-[#666]'
                            : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-bold text-sm">{m.title}</div>
                      <div className="text-xs opacity-75 mt-0.5">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-75 mb-2">
                  Team Prestige Setup
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'DEFAULT' as PrestigeMode, label: 'Default' },
                    { id: 'RANDOM' as PrestigeMode, label: 'Randomize' },
                    { id: 'EQUALIZE' as PrestigeMode, label: 'Equalize (60)' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPrestige(p.id)}
                      className={`py-2 px-2 rounded text-xs font-bold border transition cursor-pointer ${
                        selectedPrestige === p.id
                          ? 'border-[#5994DE] bg-[#5994DE] text-white'
                          : darkTheme
                            ? 'border-[#444] hover:bg-[#383838]'
                            : 'border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowNewGameModal(false)}
                className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${btnSecondary}`}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowNewGameModal(false);
                  onStartNewGame(selectedPrestige, selectedMode, pendingCustomUniverse);
                }}
                className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] hover:bg-[#4a78ec] text-white cursor-pointer"
              >
                Select Team →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Load / Delete Save Modal */}
      {saveModalMode && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-lg border p-5 max-h-[85vh] flex flex-col ${cardClass}`}>
            <h2 className="text-lg font-bold mb-3">
              {saveModalMode === 'LOAD' ? 'Load Saved League' : 'Delete Saved League'}
            </h2>
            <div className="overflow-y-auto space-y-1.5 flex-1 pr-1">
              {saveSlots.map((slot) => (
                <button
                  key={slot.slot}
                  disabled={slot.empty || busySlot !== null}
                  onClick={async () => {
                    if (slot.empty || busySlot !== null) return;
                    setBusySlot(slot.slot);
                    try {
                      if (saveModalMode === 'LOAD') {
                        const loaded = await loadLeagueFromSlot(slot.slot);
                        if (loaded) {
                          setSaveModalMode(null);
                          onLoadLeague(loaded);
                        } else {
                          setStatusMsg(`Failed to load Slot ${slot.slot + 1}. Save data may be missing or corrupted.`);
                        }
                      } else {
                        await deleteSaveSlot(slot.slot);
                        setSaveSlots(await listSaveSlots());
                      }
                    } finally {
                      setBusySlot(null);
                    }
                  }}
                  className={`w-full text-left p-2.5 rounded border text-xs flex justify-between items-center transition ${
                    slot.empty
                      ? 'opacity-40 cursor-not-allowed border-transparent bg-black/10'
                      : 'cursor-pointer border-[#444] hover:border-[#5994DE] bg-black/15'
                  }`}
                >
                  <div>
                    <div className="font-bold">
                      Slot {slot.slot + 1}: {slot.label}
                    </div>
                    {!slot.empty && (slot.coachName || slot.savedAt) && (
                      <div className="opacity-70 text-[11px]">
                        {slot.coachName ? `HC ${slot.coachName} • ` : ''}
                        {slot.gameMode}
                        {slot.savedAt ? ` • ${new Date(slot.savedAt).toLocaleDateString()}` : ''}
                      </div>
                    )}
                  </div>
                  {!slot.empty && (
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        saveModalMode === 'DELETE' ? 'bg-[#f14e4e] text-white' : 'bg-[#5994DE] text-white'
                      }`}
                    >
                      {busySlot === slot.slot
                        ? '...'
                        : saveModalMode === 'DELETE'
                          ? 'Delete'
                          : 'Load'}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setSaveModalMode(null)}
                className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${btnSecondary}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Modal (Manual / Changelog / Credits) */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-lg border p-5 max-h-[85vh] flex flex-col ${cardClass}`}>
            <h2 className="text-lg font-bold mb-3">
              {infoModal === 'MANUAL' && 'Game Manual'}
              {infoModal === 'CHANGES' && 'CFB-Coach Career Edition Features'}
              {infoModal === 'CREDITS' && 'Credits & Acknowledgements'}
            </h2>
            <div className="overflow-y-auto text-xs leading-relaxed space-y-3 flex-1 pr-1 opacity-90">
              {infoModal === 'MANUAL' && (
                <>
                  <p>
                    <strong>Career & Dynasty Modes:</strong> Manage your roster, set your offensive & defensive playbooks,
                    adjust your depth chart & redshirts, and simulate week-by-week through the 12-game regular season,
                    Conference Championships, 32 Bowl Games, and the College Football Playoffs.
                  </p>
                  <p>
                    <strong>Playbooks:</strong> Choose from 6 offensive schemes (Pro-Style, Smash Mouth, West Coast,
                    Spread, Read-Option, Run-Pass Option) and 5 defensive schemes (4-3 Man, 4-6 Bear, Cover 0, Cover 2,
                    Cover 3). High-rated coaches will adapt mid-game to counter predictable playbooks!
                  </p>
                  <p>
                    <strong>Recruiting:</strong> After the National Championship, enter Recruiting to replace graduating
                    seniors and early NFL draft entrants. Balance positional minimums with 5-star talent and transfer portal
                    targets.
                  </p>
                </>
              )}
              {infoModal === 'CHANGES' && (
                <ul className="list-disc pl-4 space-y-1.5">
                  <li>130-team universe across 11 conferences (including Independents) + 32 Bowl Games & CFP</li>
                  <li>Career Mode with 6-year coaching contracts, extensions, firing, and Coaching Carousel offers</li>
                  <li>10 positions (QB, RB, WR, TE, OL, K, DL, LB, CB, S) with 4 position-specific attributes each</li>
                  <li>Medical Redshirts, Transfer Portal, Walk-Ons, and 7-Round NFL Mock Draft</li>
                  <li>AP Poll History, League Records, Team Records, Hall of Fame, and Coach Database</li>
                  <li>Custom Universe, Custom Roster, and Custom Coaches CSV/TXT import + 20 local save slots</li>
                </ul>
              )}
              {infoModal === 'CREDITS' && (
                <div className="space-y-2">
                  <p>
                    Original <em>Football Coach</em> created by Achi Jones (2016).
                  </p>
                  <p>
                    <em>College Football Coach: Career Edition</em> developed & expanded by Anthony Nguyen (Antdroid,
                    2017–2019).
                  </p>
                  <p>Full repository files from antdroidx/CFB-Coach-v1 preserved and ported to interactive Web Edition.</p>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded text-xs font-bold bg-[#5994DE] text-white cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
