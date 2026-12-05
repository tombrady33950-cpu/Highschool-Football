import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { STATES } from './data';
import { updateTeamTalentRatings } from './gameSim';
import { ensureCoachingStaff } from './coachingStaff';
import {
  clamp,
  computePlayerOverall,
  createHeadCoach,
  createPlayer,
  emptyStats,
  nextId,
  sortRosterByPosAndOvr,
} from './players';
import {
  Game,
  GamePlayerStatLine,
  League,
  Player,
  PlayerStats,
  Position,
  Recruit,
  SaveSlotMeta,
} from './types';

const SAVE_KEY_PREFIX = 'cfb_coach_save_slot_';
const META_INDEX_KEY = 'cfb_coach_meta_v2';
const PACK_PREFIX = 'CFB2:';
const MAX_SLOTS = 20;

const IDB_NAME = 'cfb_coach_saves_db';
const IDB_VERSION = 1;
const IDB_STORE = 'saves';

type SparseStats = Partial<PlayerStats>;

type PackedPlayer = [
  string, // 0: id
  string, // 1: name
  Position, // 2: position
  number, // 3: year
  number, // 4: ratOvr
  number, // 5: ratOvrStart
  number, // 6: ratPot
  number, // 7: ratFootIQ
  number, // 8: ratDur
  number, // 9: ratImprovement
  number, // 10: homeState
  number, // 11: personality
  number, // 12: height
  number, // 13: weight
  number, // 14: recruitRating
  number, // 15: cost
  number, // 16: attr1
  number, // 17: attr2
  number, // 18: attr3
  number, // 19: attr4
  number, // 20: boolean flags bitmask
  Player['injury'], // 21: injury
  number, // 22: weeksSuspended
  number, // 23: troubledTimes
  number, // 24: careerHeismans
  number, // 25: careerAllAmerican
  number, // 26: careerAllConference
  number, // 27: careerTopFreshman
  number, // 28: careerAllFreshman
  SparseStats | 0, // 29: seasonStats
  SparseStats | 0 // 30: careerStats
];

function compactStats(st: PlayerStats): SparseStats | 0 {
  const out: Record<string, number> = {};
  let hasAny = false;
  for (const [k, v] of Object.entries(st)) {
    if (typeof v === 'number' && v !== 0) {
      out[k] = v;
      hasAny = true;
    }
  }
  return hasAny ? (out as SparseStats) : 0;
}

function expandStats(sparse: SparseStats | PlayerStats | 0 | undefined): PlayerStats {
  const base = emptyStats();
  if (sparse && typeof sparse === 'object') {
    Object.assign(base, sparse);
  }
  return base;
}

function compactPlayer(p: Player): PackedPlayer {
  const flags =
    (p.isRedshirt ? 1 : 0) |
    (p.wasRedshirt ? 2 : 0) |
    (p.isMedicalRS ? 4 : 0) |
    (p.isTransfer ? 8 : 0) |
    (p.isGradTransfer ? 16 : 0) |
    (p.isWalkOn ? 32 : 0) |
    (p.isInjured ? 64 : 0) |
    (p.isSuspended ? 128 : 0) |
    (p.wonHeisman ? 256 : 0) |
    (p.wonAllAmerican ? 512 : 0) |
    (p.wonAllConference ? 1024 : 0) |
    (p.wonTopFreshman ? 2048 : 0) |
    (p.wonAllFreshman ? 4096 : 0);

  return [
    p.id,
    p.name,
    p.position,
    p.year,
    p.ratOvr,
    p.ratOvrStart,
    p.ratPot,
    p.ratFootIQ,
    p.ratDur,
    p.ratImprovement,
    p.homeState,
    p.personality,
    p.height,
    p.weight,
    p.recruitRating,
    p.cost,
    p.attr1,
    p.attr2,
    p.attr3,
    p.attr4,
    flags,
    p.injury,
    p.weeksSuspended,
    p.troubledTimes,
    p.careerHeismans,
    p.careerAllAmerican,
    p.careerAllConference,
    p.careerTopFreshman,
    p.careerAllFreshman,
    compactStats(p.seasonStats),
    compactStats(p.careerStats),
  ];
}

function expandPlayer(raw: PackedPlayer | Player): Player {
  if (!Array.isArray(raw)) {
    return {
      ...raw,
      seasonStats: expandStats(raw.seasonStats),
      careerStats: expandStats(raw.careerStats),
    };
  }
  const flags = raw[20] || 0;
  return {
    id: raw[0],
    name: raw[1],
    position: raw[2],
    year: raw[3],
    ratOvr: raw[4],
    ratOvrStart: raw[5],
    ratPot: raw[6],
    ratFootIQ: raw[7],
    ratDur: raw[8],
    ratImprovement: raw[9],
    homeState: raw[10],
    personality: raw[11],
    height: raw[12],
    weight: raw[13],
    recruitRating: raw[14],
    cost: raw[15],
    attr1: raw[16],
    attr2: raw[17],
    attr3: raw[18],
    attr4: raw[19],
    isRedshirt: Boolean(flags & 1),
    wasRedshirt: Boolean(flags & 2),
    isMedicalRS: Boolean(flags & 4),
    isTransfer: Boolean(flags & 8),
    isGradTransfer: Boolean(flags & 16),
    isWalkOn: Boolean(flags & 32),
    isInjured: Boolean(flags & 64),
    injury: raw[21] ?? null,
    isSuspended: Boolean(flags & 128),
    weeksSuspended: raw[22] || 0,
    troubledTimes: raw[23] || 0,
    wonHeisman: Boolean(flags & 256),
    wonAllAmerican: Boolean(flags & 512),
    wonAllConference: Boolean(flags & 1024),
    wonTopFreshman: Boolean(flags & 2048),
    wonAllFreshman: Boolean(flags & 4096),
    careerHeismans: raw[24] || 0,
    careerAllAmerican: raw[25] || 0,
    careerAllConference: raw[26] || 0,
    careerTopFreshman: raw[27] || 0,
    careerAllFreshman: raw[28] || 0,
    seasonStats: expandStats(raw[29]),
    careerStats: expandStats(raw[30]),
  };
}

function compactBoxLine(b: GamePlayerStatLine): GamePlayerStatLine {
  const out: Record<string, unknown> = {
    playerId: b.playerId,
    name: b.name,
    position: b.position,
  };
  for (const [k, v] of Object.entries(b)) {
    if (k === 'playerId' || k === 'name' || k === 'position') continue;
    if (v !== 0 && v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out as unknown as GamePlayerStatLine;
}

export function packLeague(league: League, trimCpuGameDetails = false): Uint8Array {
  const packedTeams: Record<string, unknown> = {};
  for (const [abbr, t] of Object.entries(league.teams)) {
    packedTeams[abbr] = {
      ...t,
      roster: t.roster.map(compactPlayer),
    };
  }

  const packedGames: Record<string, unknown> = {};
  for (const [gid, g] of Object.entries(league.games)) {
    const isCpuRegSeason =
      trimCpuGameDetails &&
      g.week <= 12 &&
      g.homeAbbr !== league.userTeamAbbr &&
      g.awayAbbr !== league.userTeamAbbr;

    if (isCpuRegSeason) {
      packedGames[gid] = {
        ...g,
        gameEventLog: '',
        homeBox: [],
        awayBox: [],
      };
    } else {
      packedGames[gid] = {
        ...g,
        homeBox: (g.homeBox || []).map(compactBoxLine),
        awayBox: (g.awayBox || []).map(compactBoxLine),
      };
    }
  }

  const packedUpcoming = (league.upcomingFreshmanClass || []).map((r) => ({
    ...r,
    player: compactPlayer(r.player),
  }));

  const packedPool = (league.recruitingPool || []).map((r) => ({
    ...r,
    player: compactPlayer(r.player),
  }));

  const packedRecruited = (league.recruitedPlayers || []).map(compactPlayer);

  const payload = {
    __v: 2,
    ...league,
    teams: packedTeams,
    games: packedGames,
    upcomingFreshmanClass: packedUpcoming,
    recruitingPool: packedPool,
    recruitedPlayers: packedRecruited,
  };

  const jsonBytes = strToU8(JSON.stringify(payload));
  return deflateSync(jsonBytes, { level: 6 });
}

function rehydrateLeague(parsed: Record<string, unknown>): League {
  if (!parsed || typeof parsed !== 'object' || !parsed.teams || !parsed.conferences) {
    throw new Error('Invalid CFB Coach save data.');
  }

  const rawTeams = parsed.teams as Record<string, Record<string, unknown>>;
  const teams: League['teams'] = {};
  for (const [abbr, t] of Object.entries(rawTeams)) {
    const rawRoster = Array.isArray(t.roster) ? (t.roster as Array<PackedPlayer | Player>) : [];
    teams[abbr] = {
      ...(t as unknown as League['teams'][string]),
      roster: rawRoster.map(expandPlayer),
    };
  }

  const rawGames = (parsed.games || {}) as Record<string, Partial<Game>>;
  const games: Record<string, Game> = {};
  for (const [gid, g] of Object.entries(rawGames)) {
    games[gid] = {
      ...(g as Game),
      gameEventLog: g.gameEventLog ?? '',
      homeBox: Array.isArray(g.homeBox) ? g.homeBox : [],
      awayBox: Array.isArray(g.awayBox) ? g.awayBox : [],
    };
  }

  const rawUpcoming = Array.isArray(parsed.upcomingFreshmanClass) ? parsed.upcomingFreshmanClass : [];
  const upcomingFreshmanClass: Recruit[] = rawUpcoming.map(
    (r: { player: PackedPlayer | Player } & Omit<Recruit, 'player'>) => ({
      ...r,
      player: expandPlayer(r.player),
    })
  );

  const rawPool = Array.isArray(parsed.recruitingPool) ? parsed.recruitingPool : [];
  const recruitingPool: Recruit[] = rawPool.map((r: { player: PackedPlayer | Player } & Omit<Recruit, 'player'>) => ({
    ...r,
    player: expandPlayer(r.player),
  }));

  const rawRecruited = Array.isArray(parsed.recruitedPlayers)
    ? (parsed.recruitedPlayers as Array<PackedPlayer | Player>)
    : [];
  const recruitedPlayers: Player[] = rawRecruited.map(expandPlayer);

  const clean = { ...parsed };
  delete clean.__v;

  const hydrated = {
    ...(clean as unknown as League),
    teams,
    games,
    upcomingFreshmanClass,
    recruitingPool,
    recruitedPlayers,
  };
  ensureCoachingStaff(hydrated);
  return hydrated;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const end = Math.min(i + CHUNK, bytes.length);
    let chunkStr = '';
    for (let j = i; j < end; j++) {
      chunkStr += String.fromCharCode(bytes[j]);
    }
    bin += chunkStr;
  }
  return btoa(bin);
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function unpackLeague(raw: string | Uint8Array): League {
  if (raw instanceof Uint8Array) {
    const jsonStr = strFromU8(inflateSync(raw));
    return rehydrateLeague(JSON.parse(jsonStr) as Record<string, unknown>);
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith(PACK_PREFIX)) {
    const bytes = base64ToUint8(trimmed.slice(PACK_PREFIX.length));
    const jsonStr = strFromU8(inflateSync(bytes));
    return rehydrateLeague(JSON.parse(jsonStr) as Record<string, unknown>);
  }
  return rehydrateLeague(JSON.parse(trimmed) as Record<string, unknown>);
}

function buildSlotMeta(
  slot: number,
  league: League,
  sizeKB: number,
  storageBackend: SaveSlotMeta['storageBackend']
): SaveSlotMeta {
  const userTeam = league.teams?.[league.userTeamAbbr];
  const record = `${userTeam?.wins ?? 0}-${userTeam?.losses ?? 0}`;
  return {
    slot,
    empty: false,
    label: `${league.year} | ${userTeam?.name || league.userTeamAbbr} (${record})`,
    year: league.year,
    teamName: userTeam?.name || league.userTeamAbbr,
    record,
    coachName: userTeam?.coach?.name,
    gameMode: league.gameMode,
    savedAt: new Date().toISOString(),
    sizeKB,
    storageBackend,
  };
}

function readMetaIndex(): Record<number, SaveSlotMeta> {
  try {
    const raw = localStorage.getItem(META_INDEX_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<number, SaveSlotMeta>;
  } catch {
    return {};
  }
}

function writeMetaIndex(index: Record<number, SaveSlotMeta>): void {
  try {
    localStorage.setItem(META_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore metadata persistence error if storage completely blocked
  }
}

// ---------- IndexedDB Backing Store ----------

interface IDBSaveRecord {
  slot: number;
  bytes: Uint8Array;
  meta: SaveSlotMeta;
}

function openSavesDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'slot' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutSave(record: IDBSaveRecord): Promise<boolean> {
  const db = await openSavesDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function idbGetSave(slot: number): Promise<IDBSaveRecord | null> {
  const db = await openSavesDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(slot);
      req.onsuccess = () => {
        const res = (req.result as IDBSaveRecord | undefined) || null;
        db.close();
        resolve(res);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbDeleteSave(slot: number): Promise<void> {
  const db = await openSavesDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(slot);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function idbListMeta(): Promise<Record<number, SaveSlotMeta>> {
  const db = await openSavesDB();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => {
        const map: Record<number, SaveSlotMeta> = {};
        const items = (req.result as IDBSaveRecord[]) || [];
        for (const item of items) {
          if (item && typeof item.slot === 'number' && item.meta) {
            map[item.slot] = item.meta;
          }
        }
        db.close();
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
      resolve({});
    }
  });
}

// ---------- Public Save/Load API ----------

export function listSaveSlotsFast(): SaveSlotMeta[] {
  const metaIndex = readMetaIndex();
  const slots: SaveSlotMeta[] = [];

  for (let i = 0; i < MAX_SLOTS; i++) {
    const indexedMeta = metaIndex[i];
    if (indexedMeta && !indexedMeta.empty) {
      slots.push(indexedMeta);
      continue;
    }

    // Backwards compatibility: detect raw/legacy localStorage keys without metadata index
    try {
      const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${i}`);
      if (!raw) {
        slots.push({ slot: i, empty: true, label: 'EMPTY' });
      } else {
        const parsed = unpackLeague(raw);
        const meta = buildSlotMeta(i, parsed, Math.round(raw.length / 1024), 'localStorage');
        metaIndex[i] = meta;
        slots.push(meta);
      }
    } catch {
      slots.push({ slot: i, empty: true, label: 'EMPTY' });
    }
  }

  return slots;
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  const metaIndex = readMetaIndex();
  const idbMeta = await idbListMeta();
  let metaDirty = false;
  const slots: SaveSlotMeta[] = [];

  for (let i = 0; i < MAX_SLOTS; i++) {
    const fromIdb = idbMeta[i];
    const fromLsMeta = metaIndex[i];

    if (fromIdb && !fromIdb.empty) {
      const merged =
        fromLsMeta && !fromLsMeta.empty && fromLsMeta.savedAt === fromIdb.savedAt
          ? fromLsMeta
          : fromIdb;
      slots.push(merged);
      if (!fromLsMeta || fromLsMeta.savedAt !== merged.savedAt) {
        metaIndex[i] = merged;
        metaDirty = true;
      }
      continue;
    }

    if (fromLsMeta && !fromLsMeta.empty) {
      // Ensure the localStorage blob actually exists if IndexedDB didn't have it
      let hasLsBlob = false;
      try {
        hasLsBlob = Boolean(localStorage.getItem(`${SAVE_KEY_PREFIX}${i}`));
      } catch {
        hasLsBlob = false;
      }
      if (hasLsBlob) {
        slots.push(fromLsMeta);
        continue;
      }
      delete metaIndex[i];
      metaDirty = true;
    }

    // Legacy raw key check
    try {
      const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${i}`);
      if (raw) {
        const parsed = unpackLeague(raw);
        const meta = buildSlotMeta(i, parsed, Math.round(raw.length / 1024), 'localStorage');
        metaIndex[i] = meta;
        metaDirty = true;
        slots.push(meta);
        continue;
      }
    } catch {
      // ignore corrupted slot
    }

    slots.push({ slot: i, empty: true, label: 'EMPTY' });
  }

  if (metaDirty) {
    writeMetaIndex(metaIndex);
  }

  return slots;
}

export interface SaveResult {
  ok: boolean;
  sizeKB?: number;
  backend?: SaveSlotMeta['storageBackend'];
  error?: string;
}

export async function saveLeagueToSlot(slot: number, league: League): Promise<SaveResult> {
  let fullBytes: Uint8Array;
  try {
    fullBytes = packLeague(league, false);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to serialize league data.',
    };
  }

  const sizeKB = Math.max(1, Math.round(fullBytes.byteLength / 1024));
  const preliminaryMeta = buildSlotMeta(slot, league, sizeKB, 'both');

  // 1. Save full lossless compressed league to IndexedDB (hundreds of MB capacity)
  const idbOk = await idbPutSave({
    slot,
    bytes: fullBytes,
    meta: preliminaryMeta,
  });

  // 2. Also save compressed Base64 payload to localStorage when space permits
  let lsOk = false;
  try {
    const encodedFull = `${PACK_PREFIX}${uint8ToBase64(fullBytes)}`;
    localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, encodedFull);
    lsOk = true;
  } catch {
    // Try compacting non-user CPU game details (~420 KB compressed) so localStorage can fit more leagues
    try {
      const trimmedBytes = packLeague(league, true);
      const encodedTrimmed = `${PACK_PREFIX}${uint8ToBase64(trimmedBytes)}`;
      localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, encodedTrimmed);
      lsOk = true;
    } catch {
      // Remove any stale localStorage payload for this slot so it never shadows the fresh IndexedDB save
      try {
        localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
      } catch {
        // ignore
      }
    }
  }

  if (!idbOk && !lsOk) {
    return {
      ok: false,
      error: 'Browser storage is full or disabled. Delete an older save slot or export a .json backup.',
    };
  }

  const backend: SaveSlotMeta['storageBackend'] =
    idbOk && lsOk ? 'both' : idbOk ? 'indexedDB' : 'localStorage';

  const finalMeta: SaveSlotMeta = {
    ...preliminaryMeta,
    storageBackend: backend,
  };

  if (idbOk && backend !== 'both') {
    await idbPutSave({ slot, bytes: fullBytes, meta: finalMeta });
  }

  const metaIndex = readMetaIndex();
  metaIndex[slot] = finalMeta;
  writeMetaIndex(metaIndex);

  return { ok: true, sizeKB, backend };
}

export async function loadLeagueFromSlot(slot: number): Promise<League | null> {
  // Prefer IndexedDB first since it always holds the full lossless save
  try {
    const idbRecord = await idbGetSave(slot);
    if (idbRecord?.bytes) {
      return unpackLeague(idbRecord.bytes);
    }
  } catch {
    // fall back to localStorage
  }

  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
    if (!raw) return null;
    return unpackLeague(raw);
  } catch {
    return null;
  }
}

export async function deleteSaveSlot(slot: number): Promise<void> {
  await idbDeleteSave(slot);
  try {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
  } catch {
    // ignore storage errors
  }
  const metaIndex = readMetaIndex();
  delete metaIndex[slot];
  writeMetaIndex(metaIndex);
}

export function exportLeagueJSON(league: League): void {
  const blob = new Blob([JSON.stringify(league, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cfb_coach_${league.year}_${league.userTeamAbbr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importCustomRosterCSV(league: League, csvText: string): number {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let imported = 0;
  const cleared = new Set<string>();
  const validPos = new Set<Position>(['QB', 'RB', 'WR', 'TE', 'OL', 'K', 'DL', 'LB', 'CB', 'S']);

  for (const line of lines) {
    const parts = line.split(',').map((s) => s.trim());
    if (parts.length < 4) continue;
    const teamKey = parts[0].toUpperCase();
    const team =
      league.teams[teamKey] ||
      Object.values(league.teams).find((t) => t.name.toLowerCase() === parts[0].toLowerCase());
    if (!team) continue;

    const pos = parts[1].toUpperCase() as Position;
    if (!validPos.has(pos)) continue;

    const name = parts[2];
    const yr = Math.max(1, Math.min(4, parseInt(parts[3], 10) || 1));
    const ovr = Math.max(40, Math.min(98, parseInt(parts[4] || '70', 10) || 70));

    if (!cleared.has(team.abbr)) {
      team.roster = [];
      cleared.add(team.abbr);
    }

    const p = createPlayer(pos, yr, 3, team.teamPrestige, team.location, undefined, {
      customName: name,
      customOvr: ovr,
    });
    p.ratOvr = computePlayerOverall(pos, p.attr1, p.attr2, p.attr3, p.attr4);
    team.roster.push(p);
    imported++;
  }

  for (const abbr of cleared) {
    const t = league.teams[abbr];
    sortRosterByPosAndOvr(t.roster);
    updateTeamTalentRatings(t);
  }
  return imported;
}

export function importCustomCoachesCSV(league: League, csvText: string): number {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let imported = 0;
  for (const line of lines) {
    const parts = line.split(',').map((s) => s.trim());
    if (parts.length < 2) continue;
    const team =
      league.teams[parts[0].toUpperCase()] ||
      Object.values(league.teams).find((t) => t.name.toLowerCase() === parts[0].toLowerCase());
    if (!team) continue;
    const name = parts[1];
    const hc = createHeadCoach(
      team.abbr,
      Math.max(1, Math.round(team.teamPrestige / 16)),
      team.teamPrestige,
      undefined,
      false,
      name
    );
    if (parts[2] && !isNaN(Number(parts[2]))) hc.age = parseInt(parts[2], 10);
    if (parts[3] && !isNaN(Number(parts[3]))) hc.ratOff = parseInt(parts[3], 10);
    if (parts[4] && !isNaN(Number(parts[4]))) hc.ratDef = parseInt(parts[4], 10);
    hc.ratOvr = Math.round((hc.ratOff + hc.ratDef + hc.ratTalent + hc.ratDiscipline) / 4);
    team.coach = hc;
    imported++;
  }
  return imported;
}

export function exportFreshmanClassCSV(recruits: Recruit[], classYear: number): void {
  const header =
    'Position,Name,Stars,Ovr,Pot,FootIQ,Durability,Personality,HomeState,HeightIn,Weight,Attr1,Attr2,Attr3,Attr4,Cost';
  const rows = recruits
    .filter((r) => !r.isTransfer)
    .map((r) => {
      const p = r.player;
      const safeName = p.name.includes(',') ? `"${p.name.replace(/"/g, '""')}"` : p.name;
      const stateStr = STATES[p.homeState] || 'TX';
      return [
        p.position,
        safeName,
        p.recruitRating,
        p.ratOvr,
        p.ratPot,
        p.ratFootIQ,
        p.ratDur,
        p.personality,
        stateStr,
        p.height,
        p.weight,
        p.attr1,
        p.attr2,
        p.attr3,
        p.attr4,
        r.cost,
      ].join(',');
    });

  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cfb_coach_${classYear}_freshman_class.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFreshmanClassJSON(recruits: Recruit[], classYear: number): void {
  const freshmanOnly = recruits.filter((r) => !r.isTransfer);
  const payload = {
    version: 1,
    classYear,
    recruits: freshmanOnly,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cfb_coach_${classYear}_freshman_class.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseHeightInput(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const ftIn = trimmed.match(/^(\d+)\s*['-]\s*(\d+)/);
  if (ftIn) {
    return clamp(parseInt(ftIn[1], 10) * 12 + parseInt(ftIn[2], 10), 56, 88);
  }
  const num = parseInt(trimmed, 10);
  return Number.isNaN(num) ? fallback : clamp(num, 56, 88);
}

function parseStateInput(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const idxByAbbr = STATES.findIndex((s) => s.toUpperCase() === trimmed.toUpperCase());
  if (idxByAbbr !== -1) return idxByAbbr;
  const num = parseInt(trimmed, 10);
  return Number.isNaN(num) ? fallback : clamp(num, 0, STATES.length - 1);
}

export function parseFreshmanClassImport(
  rawText: string,
  refPrestige = 65,
  refLocation = 2
): Recruit[] {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  const validPos = new Set<Position>(['QB', 'RB', 'WR', 'TE', 'OL', 'K', 'DL', 'LB', 'CB', 'S']);

  if (cleaned.startsWith('{') || cleaned.startsWith('[')) {
    const parsed = JSON.parse(cleaned) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { recruits?: unknown[] }).recruits)
        ? (parsed as { recruits: unknown[] }).recruits
        : null;

    if (!arr) {
      throw new Error('Invalid JSON freshman class format.');
    }

    const recruits: Recruit[] = [];
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const recObj = item as Partial<Recruit> & Partial<Player>;
      const rawPlayer = (recObj.player && typeof recObj.player === 'object' ? recObj.player : recObj) as Partial<Player>;
      const pos = String(rawPlayer.position || '').toUpperCase() as Position;
      if (!validPos.has(pos)) continue;

      const stars = clamp(Number(rawPlayer.recruitRating ?? 3), 0, 5);
      const base = createPlayer(pos, 1, Math.max(1, stars), refPrestige, refLocation, undefined, {
        customName: rawPlayer.name ? String(rawPlayer.name) : undefined,
        customOvr: typeof rawPlayer.ratOvr === 'number' ? clamp(rawPlayer.ratOvr, 35, 99) : undefined,
      });

      const a1 = typeof rawPlayer.attr1 === 'number' ? clamp(rawPlayer.attr1, 1, 99) : base.attr1;
      const a2 = typeof rawPlayer.attr2 === 'number' ? clamp(rawPlayer.attr2, 1, 99) : base.attr2;
      const a3 = typeof rawPlayer.attr3 === 'number' ? clamp(rawPlayer.attr3, 1, 99) : base.attr3;
      const a4 = typeof rawPlayer.attr4 === 'number' ? clamp(rawPlayer.attr4, 1, 99) : base.attr4;
      const ovr = computePlayerOverall(pos, a1, a2, a3, a4);
      const cost = Math.max(20, Number(recObj.cost ?? rawPlayer.cost ?? base.cost));

      const player: Player = {
        ...base,
        ...rawPlayer,
        id: nextId('pl'),
        position: pos,
        year: 1,
        recruitRating: stars,
        isWalkOn: stars === 0,
        isTransfer: false,
        isGradTransfer: false,
        isRedshirt: false,
        wasRedshirt: false,
        isMedicalRS: false,
        attr1: a1,
        attr2: a2,
        attr3: a3,
        attr4: a4,
        ratOvr: ovr,
        ratOvrStart: ovr,
        cost,
        seasonStats: emptyStats(),
        careerStats: emptyStats(),
      };

      recruits.push({
        player,
        cost,
        isTransfer: false,
        isGradTransfer: false,
      });
    }

    if (recruits.length === 0) {
      throw new Error('No valid freshman prospects found in JSON.');
    }
    recruits.sort((a, b) => b.player.ratOvr - a.player.ratOvr);
    return recruits;
  }

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const recruits: Recruit[] = [];

  for (const line of lines) {
    const parts = splitCsvRow(line);
    if (parts.length < 2) continue;
    const posStr = parts[0].toUpperCase();
    if (posStr === 'POS' || posStr === 'POSITION') continue;
    const pos = posStr as Position;
    if (!validPos.has(pos)) continue;

    const name = parts[1] || undefined;
    const stars = parts[2] !== undefined && parts[2] !== '' ? clamp(parseInt(parts[2], 10) || 3, 0, 5) : 3;
    const targetOvr =
      parts[3] !== undefined && parts[3] !== '' ? clamp(parseInt(parts[3], 10) || 70, 35, 99) : undefined;

    const base = createPlayer(pos, 1, Math.max(1, stars), refPrestige, refLocation, undefined, {
      customName: name,
      customOvr: targetOvr,
    });

    const parseOptNum = (idx: number, fallback: number, min = 1, max = 99) => {
      const val = parts[idx];
      if (val === undefined || val === '') return fallback;
      const n = parseInt(val, 10);
      return Number.isNaN(n) ? fallback : clamp(n, min, max);
    };

    base.recruitRating = stars;
    base.isWalkOn = stars === 0;
    base.ratPot = parseOptNum(4, base.ratPot);
    base.ratFootIQ = parseOptNum(5, base.ratFootIQ);
    base.ratDur = parseOptNum(6, base.ratDur);
    base.personality = parseOptNum(7, base.personality);
    base.homeState = parseStateInput(parts[8], base.homeState);
    base.height = parseHeightInput(parts[9], base.height);
    base.weight = parseOptNum(10, base.weight, 120, 450);

    const hasExplicitAttrs =
      parts[11] !== undefined &&
      parts[11] !== '' &&
      parts[12] !== undefined &&
      parts[12] !== '' &&
      parts[13] !== undefined &&
      parts[13] !== '' &&
      parts[14] !== undefined &&
      parts[14] !== '';

    if (hasExplicitAttrs) {
      base.attr1 = parseOptNum(11, base.attr1);
      base.attr2 = parseOptNum(12, base.attr2);
      base.attr3 = parseOptNum(13, base.attr3);
      base.attr4 = parseOptNum(14, base.attr4);
    }

    base.ratOvr = computePlayerOverall(pos, base.attr1, base.attr2, base.attr3, base.attr4);
    base.ratOvrStart = base.ratOvr;
    const cost = Math.max(20, parseOptNum(15, base.cost, 20, 5000));
    base.cost = cost;

    recruits.push({
      player: base,
      cost,
      isTransfer: false,
      isGradTransfer: false,
    });
  }

  if (recruits.length === 0) {
    throw new Error('No valid freshman prospects found. Expected CSV columns: Position,Name,Stars,Ovr,...');
  }

  recruits.sort((a, b) => b.player.ratOvr - a.player.ratOvr);
  return recruits;
}
