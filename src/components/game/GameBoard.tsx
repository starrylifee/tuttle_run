import { memo } from 'react';
import { MAP_HEIGHT, MAP_WIDTH, OBSTACLES, TREASURE_CATCH_RADIUS } from '../../data/gameData';
import type { Game } from '../../hooks/useGameEngine';
import type { Obstacle, Point, TurtleState } from '../../types/game';
import { clamp, distanceBetween, getPointAtDistance } from '../../utils/geometry';
import campus from '../../assets/campus.svg?raw';
import { MapSprite } from './Icon';

const point = (p: Point) => `${p.x},${p.y}`;
const labels: Record<string, [number, number]> = {
  main: [160, 72], parking: [320, 69], gate: [480, 47], guard: [555, 84],
  field: [305, 312], food: [290, 462], hall: [475, 441],
  garden: [90, 411], water: [90, 344],
};

function Footprint({ site }: { site: Obstacle }) {
  const { x, y, width, height, shape } = site;
  return shape === 'ellipse'
    ? <ellipse cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} />
    : <rect x={x} y={y} width={width} height={height} rx={3} />;
}

// Keep the static art out of the animation update path.
const School = memo(function School() {
  return (
    <g aria-hidden="true">
      <g dangerouslySetInnerHTML={{ __html: campus }} />
      <g className="footprints">
        {OBSTACLES.map(site => <Footprint key={site.id} site={site} />)}
      </g>
      <g className="signs">
        {OBSTACLES.map(site => (
          <text key={site.id} x={labels[site.tone][0]} y={labels[site.tone][1]}>{site.name}</text>
        ))}
      </g>
      <g className="ruler" transform="translate(18 469)">
        <path d="M0 11V0h50v11 M10 1v5m10-5v5m10-5v5m10-5v5" />
        <text x="25" y="-10">5cm</text>
      </g>
    </g>
  );
});

function Sparkles() {
  return <g className="sparkles">
    <path d="M0-9Q1-1 8 0 1 1 0 9-1 1-8 0-1-1 0-9Z" transform="translate(-31 -19)" />
    <path d="M0-11Q1-1 9 0 1 1 0 11-1 1-9 0-1-1 0-11Z" transform="translate(26 -27)" />
    <path d="M0-6 1-1 6 0 1 1 0 6-1 1-6 0-1-1Z" transform="translate(34 7)" />
  </g>;
}

// Leave the catch zone anchored at its real coordinates. If the two sprites
// overlap on arrival, lift the lid away from the turtle, inside the map.
function chestOffset(treasure: Point, turtle: Point) {
  const distance = distanceBetween(treasure, turtle);
  if (distance >= 55) return undefined;
  const away = distance === 0 ? -Math.PI / 2 : Math.atan2(treasure.y - turtle.y, treasure.x - turtle.x);
  for (const turn of [0, 1, -1, 1.57, -1.57, Math.PI]) {
    const x = clamp(treasure.x + Math.cos(away + turn) * (56 - distance), 43, MAP_WIDTH - 43);
    const y = clamp(treasure.y + Math.sin(away + turn) * (56 - distance), 41, MAP_HEIGHT - 36);
    if (distanceBetween(turtle, { x, y }) >= 48) {
      return `translate(${x - treasure.x} ${y - treasure.y})`;
    }
  }
  return 'translate(0 -36)';
}

function contactPosition(pose: TurtleState, boundary: boolean) {
  if (boundary) return getPointAtDistance(pose, pose.angle, -27);
  const nose = getPointAtDistance(pose, pose.angle, 29);
  const side = getPointAtDistance(nose, pose.angle + 90, 25);
  if (side.x < 14 || side.x > MAP_WIDTH - 14 || side.y < 14 || side.y > MAP_HEIGHT - 14) {
    return getPointAtDistance(nose, pose.angle - 90, 25);
  }
  return side;
}

function TurnHint({ start, turn }: { start: TurtleState; turn: number }) {
  if (!turn) return null;
  return (
    <g className="turn-hint" transform={`translate(${point(start)}) rotate(${start.angle - 180}) scale(${turn > 0 ? -1 : 1} 1)`}>
      {[7, 3.5].map(width => (
        <path key={width} strokeWidth={width} stroke={width === 7 ? '#fff9d7' : '#074d3b'}
          d="M9 36A37 37 0 0 0 36 10M29 14l7-6 4 8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
}

export function GameBoard({ game }: { game: Game }) {
  const { route, motion, failed, level, session } = game;
  const { start, treasure } = level;
  const won = session.found.includes(level.id);
  const arrived = failed || won;
  const turtle = motion?.pose ?? (arrived ? route.end : start);
  const contact = failed ? route.hit : null;
  const trace = [start, ...route.legs.map(leg => leg.end)];
  const preview = !motion && !arrived && session.screen === 'play';
  const points = (motion?.trail ?? (preview || arrived ? trace : [])).map(point).join(' ');
  const edge = Math.min(turtle.x, MAP_WIDTH - turtle.x, turtle.y, MAP_HEIGHT - turtle.y);
  const size = Math.min(won ? 64 : 76, 2 * edge);
  const firstTurn = route.legs[0]?.turn ?? 0;
  const label = `${level.id}단계. 거북이 위치 왼쪽에서 ${Math.round(turtle.x / 10)}cm, 위에서 ${Math.round(turtle.y / 10)}cm. 보물 위치 왼쪽에서 ${treasure.x / 10}cm, 위에서 ${treasure.y / 10}cm.`;

  return (
    <section className="board-area" aria-label="학교 지도">
      <div className={`board-frame${contact?.kind === 'boundary' ? ' bump' : ''}`}>
        <svg className="board" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={label}>
          <School />
          {contact?.obstacle && <g className="collision"><Footprint site={contact.obstacle} /></g>}
          <g transform={`translate(${point(treasure)})`} className={won ? 'won' : ''}>
            <circle className="catch-zone" r={TREASURE_CATCH_RADIUS} />
            <g transform={won ? chestOffset(treasure, turtle) : undefined}>
              <ellipse cy="20" rx="23" ry="6" fill="#9a641c" opacity=".25" />
              <MapSprite name={won ? 'openChest' : 'chest'} size={won ? 58 : 54} />
              <Sparkles />
            </g>
          </g>
          <g className={preview ? 'track forecast' : 'track drawn'}>
            <polyline className="underlay" points={points} />
            <polyline points={points} />
            {!preview && <circle cx={start.x} cy={start.y} r="5" />}
            {(motion?.trail ?? trace).slice(1, -1).map((p, i) =>
              <circle key={i} cx={p.x} cy={p.y} r="5.4" />)}
            {preview && trace.length > 1 && (
              <g transform={`translate(${point(route.end)}) rotate(${route.end.angle})`}>
                <circle r="9.3" />
                <path d="M0 -6 5 4 0 2-5 4Z" className="end-arrow" />
              </g>
            )}
          </g>
          {preview && <TurnHint start={start} turn={firstTurn} />}
          <g transform={`translate(${point(turtle)})`}>
            <ellipse cy="7" rx={size * .27} ry={size * .19} fill="#1c5b38" opacity=".22" />
            <g transform={`rotate(${turtle.angle})`} className={motion?.kind === 'move' ? 'walking' : ''}>
              <MapSprite name="turtle" size={size} />
            </g>
          </g>
          {contact && <g className="ouch" transform={`translate(${point(contactPosition(turtle, contact.kind === 'boundary'))})`}>
            <circle r="11" />
            <path d="M-4 -4 4 4M4 -4-4 4" />
          </g>}
        </svg>
      </div>
    </section>
  );
}
