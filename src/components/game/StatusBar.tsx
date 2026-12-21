import { LEVELS } from '../../data/gameData';
import type { Expedition } from '../../types/game';
import { Icon } from './Icon';

export function StatusBar({ session }: { session: Expedition }) {
  return <div className="progress-line">
    <ol className="steps" aria-label="단계별 탐험">
      {LEVELS.map(({ id }) => {
        const done = session.found.includes(id);
        const active = session.level === id && session.screen === 'play';
        const later = session.skipped.includes(id);
        const state = done ? '찾음' : active ? '도전 중' : later ? '나중에 풀기' : '아직';
        return <li key={id} className={done ? 'done' : active ? 'current' : later ? 'later' : ''}
          aria-current={active ? 'step' : undefined} aria-label={`${id}단계 ${state}`}>
          {done ? <Icon name="check" size={24} /> : id}
        </li>;
      })}
    </ol>
    <div className="collected" aria-live="polite">
      <Icon name="chest" size={34} /> <span>보물</span> {session.found.length} / {LEVELS.length}
    </div>
  </div>;
}
