import {
  cmToMapUnits, MAX_MOVE_CM, MIN_MOVE_CM, OBSTACLES,
  TREASURE_CATCH_RADIUS, TURTLE_RADIUS, MAP_UNITS_PER_CM,
} from '../data/gameData';
import type { CollisionResult, LevelConfig, Move, RotationDirection, TurtleState } from '../types/game';
import { distanceBetween, findCollisionOnPath, getPointAtDistance, normalizeAngle } from './geometry';

export const turns: Record<RotationDirection, number> = { left: -90, none: 0, right: 90 };
export interface Leg {
  start: TurtleState;
  end: TurtleState;
  turn: number;
  hit: CollisionResult | null;
}

export function validDistance(n: number | null): n is number {
  return n !== null && Number.isInteger(n) && n >= MIN_MOVE_CM && n <= MAX_MOVE_CM;
}

// Preview, animation and capture all share the very same walk. A turn is relative
// to the turtle's last heading, not the top edge of the screen.
export function planRoute(level: LevelConfig, moves: Move[]) {
  const legs: Leg[] = [];
  let point = level.start;
  for (const move of moves) {
    if (!validDistance(move.distanceCm)) break;
    const turn = turns[move.rotation];
    const angle = normalizeAngle(point.angle + turn);
    const length = cmToMapUnits(move.distanceCm);
    const hit = findCollisionOnPath({ ...point, angle }, length, OBSTACLES, TURTLE_RADIUS);
    const target = hit ? hit.safePoint : getPointAtDistance(point, angle, length);
    const end = { ...target, angle };
    legs.push({ start: point, end, turn, hit });
    point = end;
    if (hit) break;
  }
  const gap = Math.max(0, distanceBetween(point, level.treasure) - TREASURE_CATCH_RADIUS);
  const hit = legs[legs.length - 1]?.hit ?? null;
  return {
    legs, hit, end: point,
    caught: gap === 0 && !hit && legs.length > 0 && legs.length === moves.length,
    gapCm: Math.ceil(gap / MAP_UNITS_PER_CM),
  };
}

export type Route = ReturnType<typeof planRoute>;
