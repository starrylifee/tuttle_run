import { LEVELS, MAX_RECORDS } from '../data/gameData';
import type { Expedition, GameRecord, Move, StoredGameData } from '../types/game';
import { planRoute } from './route';

export function firstMove(): Move {
  return { rotation: 'none', distanceCm: 5 };
}

export function startExpedition(): Expedition {
  return {
    level: 1, moves: [firstMove()], found: [], skipped: [], hints: [],
    attempts: 0, startedAt: null, result: null, screen: 'play',
  };
}

const add = (numbers: number[], id: number) =>
  numbers.includes(id) ? numbers : [...numbers, id].sort((a, b) => a - b);

export function missing(s: Expedition) {
  return LEVELS.map(l => l.id).filter(id => !s.found.includes(id));
}

// Seeing the example is not a catch. Start from a neutral block even if the
// browser reloads while the answer is visible. Hints never add a record.
export function viewSolution(s: Expedition): Expedition {
  return { ...s, moves: [firstMove()], hints: add(s.hints, s.level) };
}

export function goToStage(s: Expedition, level: number): Expedition {
  if (!missing(s).includes(level)) return s;
  return { ...s, screen: 'play', level, moves: [firstMove()] };
}

export function onward(s: Expedition, skip = false): Expedition {
  if (skip && (s.screen !== 'play' || !s.hints.includes(s.level))) return s;
  if (!skip && s.screen !== 'found') return s;
  const next = skip ? { ...s, skipped: add(s.skipped, s.level) } : s;
  const todo = missing(next).filter(id => !next.skipped.includes(id));
  const target = todo.find(id => id > next.level) ?? todo[0];
  return target ? goToStage(next, target) : { ...next, screen: 'review' };
}

export function catchTreasure(data: StoredGameData, now: number, recordId: string): StoredGameData {
  const { session: s } = data;
  if (s.screen !== 'play' || s.found.includes(s.level) || s.startedAt === null) return data;
  if (!planRoute(LEVELS[s.level - 1], s.moves).caught) return data;
  const session: Expedition = {
    ...s, found: add(s.found, s.level), skipped: s.skipped.filter(id => id !== s.level),
    screen: 'found',
  };
  const pending = missing(session);
  if (pending.length) {
    if (pending.every(id => session.skipped.includes(id))) session.screen = 'review';
    return { ...data, session };
  }

  // Save the finish exactly once, at the instant of capture. Dismissing a
  // dialog or restoring an older browser tab must never award another finish.
  const result: GameRecord = {
    id: recordId,
    completedAt: new Date(now).toISOString(),
    durationMs: Math.max(0, now - s.startedAt),
  };
  const records = [...data.records, result]
    .sort((a, b) => a.durationMs - b.durationMs)
    .slice(0, MAX_RECORDS);
  return { ...data, session: { ...session, result, screen: 'finished' }, records };
}
