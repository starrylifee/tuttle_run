export type RotationDirection = 'left' | 'right' | 'none';
export interface Point { x: number; y: number }
export interface TurtleState extends Point { angle: number }

export interface MoveCommand {
  type: 'move';
  rotation: RotationDirection;
  angle: number;
  distanceCm: number;
}
export type GameCommand = MoveCommand | { type: 'catch' };

// Empty input is editable, but it is never executed as a zero-length instruction.
export interface Move {
  rotation: RotationDirection;
  distanceCm: number | null;
}

export interface Obstacle extends Point {
  id: string;
  name: string;
  width: number;
  height: number;
  shape: 'rect' | 'ellipse';
  tone: string;
}

export interface LevelConfig {
  id: number;
  label: string;
  start: TurtleState;
  treasure: Point;
  goal: string;
  solution: GameCommand[];
}

export interface CollisionResult {
  kind: 'obstacle' | 'boundary';
  safePoint: Point;
  collisionPoint: Point;
  obstacle?: Obstacle;
}

export interface GameRecord {
  id: string;
  completedAt: string;
  durationMs: number;
}

export interface Expedition {
  level: number;
  moves: Move[];
  found: number[];
  skipped: number[];
  hints: number[];
  attempts: number;
  startedAt: number | null;
  screen: 'play' | 'found' | 'review' | 'finished';
  result: GameRecord | null;
}

export interface StoredGameData {
  session: Expedition;
  records: GameRecord[];
  legacyRecords: GameRecord[];
}
