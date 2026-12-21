import { useEffect, useMemo, useRef, useState } from 'react';
import { LEVELS } from '../data/gameData';
import type { Expedition, Move, Point, TurtleState } from '../types/game';
import { formatDuration } from '../utils/time';
import { getTravelDuration } from '../utils/geometry';
import { planRoute, validDistance, type Route } from '../utils/route';
import { loadStoredGameData, saveStoredGameData } from '../utils/storage';
import {
  catchTreasure, firstMove, goToStage, onward, startExpedition, viewSolution,
} from '../utils/expedition';

export interface Motion {
  pose: TurtleState;
  trail: Point[];
  index: number;
  kind: 'turn' | 'move' | 'catch';
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Interpolate turns in the chosen direction even when crossing 0°. Distances
// are drawn at the same speed as the character and stop at the last safe point.
function animate(route: Route, paint: (motion: Motion) => void, finish: () => void) {
  let frame = 0;
  const reduce = reducedMotion();
  let index = 0;
  const trail: Point[] = [route.legs[0].start];

  function tween(ms: number, draw: (t: number) => void, done: () => void) {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / (reduce ? 30 : ms)));
      draw(reduce ? 1 : t);
      if (t >= 1) done();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  function walk() {
    const { start, end, turn, hit } = route.legs[index];
    tween(turn ? 340 : 100, t => {
      const angle = start.angle + turn * t * t * (3 - 2 * t);
      paint({ kind: 'turn', pose: { ...start, angle }, trail: [...trail], index });
    }, () => {
      tween(getTravelDuration(start, end), t => {
        const pose = {
          x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y),
          angle: end.angle,
        };
        paint({ kind: 'move', pose, trail: [...trail, pose], index });
      }, () => {
        trail.push(end);
        index += 1;
        if (hit) finish();
        else if (index < route.legs.length) walk();
        else {
          paint({ kind: 'catch', pose: end, trail, index });
          tween(220, () => {}, finish);
        }
      });
    });
  }

  walk();
  return () => cancelAnimationFrame(frame);
}

export function useGameEngine() {
  const [data, setData] = useState(loadStoredGameData);
  const [writable, setWritable] = useState(true);
  const [motion, setMotion] = useState<Motion | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  const lock = useRef(false);
  const cancel = useRef<(() => void) | null>(null);
  const { session } = data;
  const level = LEVELS[session.level - 1];
  const route = useMemo(() => planRoute(level, session.moves), [session.moves, level]);
  const invalid = session.moves.findIndex(m => !validDistance(m.distanceCm));
  const elapsed = session.result?.durationMs ?? (session.startedAt ? Math.max(0, now - session.startedAt) : 0);

  useEffect(() => { setWritable(saveStoredGameData(data)); }, [data]);
  useEffect(() => () => { cancel.current?.(); }, []);
  useEffect(() => {
    if (!session.startedAt || session.result) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [session.startedAt, session.result]);

  function update(fn: (s: Expedition) => Expedition) {
    if (lock.current) return;
    setFailed(false);
    setData(old => ({ ...old, session: fn(old.session) }));
  }

  function changeMove(index: number, change: Partial<Move>) {
    update(s => ({ ...s, moves: s.moves.map((m, i) => i === index ? { ...m, ...change } : m) }));
  }

  function addMove() {
    update(s => ({ ...s, moves: [...s.moves, firstMove()] }));
  }

  function removeMove(index: number) {
    update(s => s.moves.length === 1 ? s : { ...s, moves: s.moves.filter((_, i) => index !== i) });
  }

  function run() {
    if (lock.current || session.screen !== 'play' || !route.legs.length || invalid >= 0) return;
    lock.current = true;
    const started = Date.now();
    setNow(started);
    setFailed(false);
    setData(old => ({ ...old, session: {
      ...old.session,
      attempts: old.session.attempts + 1,
      startedAt: old.session.startedAt ?? started,
    } }));
    setMotion({ kind: 'turn', pose: level.start, trail: [level.start], index: 0 });
    cancel.current = animate(route, setMotion, () => {
      lock.current = false;
      cancel.current = null;
      setMotion(null);
      if (!route.caught) {
        setFailed(true);
        return;
      }
      const stamp = Date.now();
      const id = globalThis.crypto?.randomUUID?.() ?? String(stamp);
      setNow(stamp);
      setData(old => catchTreasure(old, stamp, id));
    });
  }

  return {
    session, level, route, motion, failed, invalid, writable, records: data.records,
    legacyRecords: data.legacyRecords, elapsedText: formatDuration(elapsed),
    changeMove, addMove, removeMove, run,
    clear: () => update(s => ({ ...s, moves: [firstMove()] })),
    restart: () => update(startExpedition),
    continue: () => update(s => onward(s)),
    seeSolution: () => update(viewSolution),
    skip: () => update(s => onward(s, true)),
    retry: (id: number) => update(s => goToStage(s, id)),
  };
}

export type Game = ReturnType<typeof useGameEngine>;
