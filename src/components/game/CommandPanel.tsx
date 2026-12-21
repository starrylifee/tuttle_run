import { useEffect, useRef } from 'react';
import { MAX_MOVE_CM, MIN_MOVE_CM } from '../../data/gameData';
import type { Game } from '../../hooks/useGameEngine';
import type { RotationDirection } from '../../types/game';
import { validDistance } from '../../utils/route';
import { Icon } from './Icon';

const directions = [
  { key: 'left', label: '왼쪽', picture: 'left' },
  { key: 'none', label: '직진', picture: 'straight' },
  { key: 'right', label: '오른쪽', picture: 'right' },
] as const;

function feedback({ route, level, motion, failed, invalid, session }: Game) {
  if (invalid >= 0) return `${invalid + 1}번에 1부터 99까지의 수를 넣어요.`;
  if (motion) {
    if (motion.kind === 'catch') return '보물 상자를 열어 볼까요?';
    const m = session.moves[motion.index];
    if (motion.kind === 'turn' && m.rotation !== 'none') {
      return `${motion.index + 1}번 · ${m.rotation === 'left' ? '왼쪽' : '오른쪽'}으로 90° 돌아요.`;
    }
    return `${motion.index + 1}번 · 앞으로 ${m.distanceCm}cm 가요.`;
  }
  if (!failed) return level.goal;
  const n = route.legs.length;
  if (route.hit?.obstacle) return `${n}번에서 ${route.hit.obstacle.name}에 닿았어요. 길을 바꿔요.`;
  if (route.hit) return `${n}번에서 지도 끝에 닿았어요. 거리를 줄여요.`;
  return `노란 원까지 약 ${route.gapCm}cm 남았어요. 길을 고쳐 봐요.`;
}

interface Props {
  game: Game;
  onAnswer: () => void;
}

export function CommandPanel({ game, onAnswer }: Props) {
  const { session: { moves }, level, failed, route, motion, invalid } = game;
  const running = Boolean(motion);
  const list = useRef<HTMLDivElement>(null);
  const previousLength = useRef(moves.length);
  const attention = failed ? route.legs.length - 1 : invalid;
  const indexToShow = running ? motion?.index : attention;

  // Only scroll the program, never pull the school map off screen.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const added = moves.length > previousLength.current;
    previousLength.current = moves.length;
    const index = added ? moves.length - 1 : indexToShow;
    if (index === undefined || index < 0) return;
    const row = box.children[index] as HTMLElement | undefined;
    if (!row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
    }
    if (added) {
      box.scrollTop = box.scrollHeight;
      row.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    }
  }, [moves.length, indexToShow]);

  function turn(index: number, rotation: RotationDirection) {
    game.changeMove(index, { rotation });
  }

  return (
    <section className="control-panel" aria-label="거북이 명령">
      <div className="panel-head">
        <div>
          <p className="eyebrow">{level.id}단계</p>
          <h2>{level.label}</h2>
        </div>
        {(moves.length > 1 || failed) && (
          <button type="button" className="text-link clear-moves" disabled={running} onClick={game.clear}>
            <Icon name="reset" size={18} />길 지우기
          </button>
        )}
      </div>
      <p id="feedback" className={`prompt${failed || invalid >= 0 ? ' trouble' : ''}`} role="status">
        {feedback(game)}
      </p>
      <div className="program">
        <div className="moves" ref={list}>
          {moves.map((move, index) => {
            const value = move.distanceCm;
            const num = index + 1;
            return (
              <div key={index} role="group" aria-label={`${num}번 이동`}
                className={`block move${attention === index ? ' wrong' : ''}${motion?.index === index ? ' active' : ''}`}>
                <span className="order">{num}</span>
                <div className="turns" role="group" aria-label="거북이가 보는 쪽에서 방향 고르기">
                  {directions.map(({ key, label, picture }) => (
                    <button type="button" key={key} disabled={running} onClick={() => turn(index, key)}
                      aria-pressed={key === move.rotation} aria-label={`${num}번 ${label}${key === 'none' ? '' : ' 90도'}`}>
                      <Icon name={picture} size={24} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <div className="stepper">
                  <button type="button" aria-label={`${num}번 1cm 줄이기`}
                    disabled={running || (value ?? MIN_MOVE_CM) <= MIN_MOVE_CM}
                    onClick={() => game.changeMove(index, { distanceCm: (value ?? MIN_MOVE_CM) - 1 })}>
                    <Icon name="minus" size={19} />
                  </button>
                  <label>
                    <input inputMode="numeric" type="text" autoComplete="off"
                      enterKeyHint="go" value={value ?? ''} disabled={running}
                      aria-label={`${num}번 이동 거리 cm`}
                      aria-invalid={!validDistance(value)} aria-describedby="feedback"
                      onFocus={e => e.currentTarget.select()}
                      onClick={e => e.currentTarget.select()}
                      onKeyDown={event => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          if (!event.nativeEvent.isComposing && !event.repeat) {
                            event.currentTarget.blur();
                            game.run();
                          }
                        }
                        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                          event.preventDefault();
                          const delta = event.key === 'ArrowUp' ? 1 : -1;
                          const distanceCm = Math.min(MAX_MOVE_CM, Math.max(MIN_MOVE_CM, (value ?? 0) + delta));
                          game.changeMove(index, { distanceCm });
                        }
                      }}
                      onChange={event => {
                        const text = event.target.value;
                        // Reject pasted values such as "100" instead of truncating them to 10 cm.
                        game.changeMove(index, { distanceCm: /^[0-9]{1,2}$/.test(text) ? Number(text) : null });
                      }}
                    />cm
                  </label>
                  <button type="button" aria-label={`${num}번 1cm 늘리기`}
                    disabled={running || (value ?? 0) >= MAX_MOVE_CM}
                    onClick={() => game.changeMove(index, { distanceCm: (value ?? 0) + 1 })}>
                    <Icon name="plus" size={19} />
                  </button>
                </div>
                {moves.length > 1 && (
                  <button className="remove" type="button" disabled={running} aria-label={`${num}번 이동 지우기`}
                    onClick={() => game.removeMove(index)}><Icon name="close" size={20} /></button>
                )}
              </div>
            );
          })}
        </div>
        <div className={`block grab${motion?.kind === 'catch' ? ' active' : ''}`}>
          <span className="order">{moves.length + 1}</span>
          <Icon name="chest" size={39} />
          <span>보물 잡기</span>
          <button type="button" className="add" disabled={running} onClick={game.addMove}>
            <Icon name="plus" size={18} />이동 추가
          </button>
        </div>
      </div>
      <div className="commands-actions">
        <button type="button" className="button button--primary run" disabled={running || invalid !== -1} onClick={game.run}>
          <Icon name="play" size={24} />{running ? '이동 중' : failed ? '다시 실행' : '실행하기'}
        </button>
        <button type="button" className="button button--subtle answer" disabled={running} onClick={onAnswer}>
          <Icon name="lock" size={19} />정답 보기
        </button>
      </div>
    </section>
  );
}
