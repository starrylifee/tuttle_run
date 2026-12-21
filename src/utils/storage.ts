import { LEVELS, MAP_UNITS_PER_CM, MAX_RECORDS } from '../data/gameData';
import type { GameRecord, Move, StoredGameData } from '../types/game';
import { firstMove, missing, startExpedition } from './expedition';
import { validDistance } from './route';

export const STORAGE_KEY = 'turtle-school-treasure-run:v2';
const OLD_KEY = 'turtle-school-treasure-run:v1';

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stageId(id: unknown): id is number {
  return typeof id === 'number' && LEVELS.some(level => level.id === id);
}

function stageIds(arr: unknown): number[] {
  return Array.isArray(arr) ? Array.from(new Set(arr.filter(stageId))) : [];
}

function readMoves(input: unknown): Move[] {
  const moves: Move[] = [];
  if (Array.isArray(input)) {
    for (const m of input) {
      if (!object(m) || m.type === 'catch') continue;
      const rotation = m.rotation === 'left' || m.rotation === 'right' ? m.rotation : 'none';
      const distance = typeof m.distanceCm === 'number' ? m.distanceCm :
        typeof m.distance === 'number' ? Math.round(m.distance / MAP_UNITS_PER_CM) : null;
      moves.push({ rotation, distanceCm: validDistance(distance) ? distance : null });
    }
  }
  return moves.length ? moves : [firstMove()];
}

function readRecord(row: unknown): GameRecord | null {
  if (!object(row) || typeof row.id !== 'string' || typeof row.completedAt !== 'string' ||
      !Number.isFinite(Date.parse(row.completedAt)) ||
      typeof row.durationMs !== 'number' || !Number.isFinite(row.durationMs) || row.durationMs < 0) {
    return null;
  }
  return { id: row.id, completedAt: row.completedAt, durationMs: row.durationMs };
}

function readRecords(rows: unknown) {
  return (Array.isArray(rows) ? rows : []).map(readRecord)
    .filter((r): r is GameRecord => Boolean(r))
    .sort((a, b) => a.durationMs - b.durationMs)
    .slice(0, MAX_RECORDS);
}

export function readSave(value: unknown, legacy = false): StoredGameData {
  const session = startExpedition();
  const data: StoredGameData = { session, records: [], legacyRecords: [] };
  if (!object(value)) return data;
  if (legacy) data.legacyRecords = readRecords(value.records);
  else {
    data.records = readRecords(value.records);
    data.legacyRecords = readRecords(value.legacyRecords);
  }
  const s = value.session;
  if (!object(s)) return data;
  if (stageId(s.level)) session.level = s.level;
  const start = legacy ? s.runStartedAt : s.startedAt;
  session.startedAt = typeof start === 'number' && Number.isFinite(start) && start > 0 ? start : null;
  session.moves = readMoves(legacy ? s.commands : s.moves);

  if (legacy) {
    // v1 saved only the level, without which challenges were solved. Continue
    // the current puzzle and offer unverified earlier levels in the recap.
    session.skipped = LEVELS.map(l => l.id).filter(id => id < session.level);
    if (!Array.isArray(s.commands) || !s.commands.length) session.moves = readMoves([s.draft]);
    return data;
  }

  session.attempts = typeof s.attempts === 'number' && Number.isSafeInteger(s.attempts)
    ? Math.max(0, s.attempts) : 0;
  session.found = stageIds(s.found);
  session.hints = stageIds(s.hints);
  session.skipped = stageIds(s.skipped).filter(id => !session.found.includes(id));
  const result = readRecord(s.result);
  const remaining = missing(session);
  if (s.screen === 'finished' && result && !remaining.length) {
    session.screen = 'finished';
    session.result = result;
  } else if (!remaining.length) {
    data.session = startExpedition();
  } else if (s.screen === 'review') {
    session.screen = 'review';
  } else if (session.found.includes(session.level)) {
    session.screen = 'found';
  }
  return data;
}

export function loadStoredGameData(): StoredGameData {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return readSave(JSON.parse(saved));
    const previous = window.localStorage.getItem(OLD_KEY);
    if (previous) return readSave(JSON.parse(previous), true);
  } catch {
    // A blocked browser store must not prevent a lesson.
  }
  return readSave(null);
}

export function saveStoredGameData(data: StoredGameData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
