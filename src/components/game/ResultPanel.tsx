import { useEffect, useRef, useState } from 'react';
import type { Game } from '../../hooks/useGameEngine';
import { LEVELS } from '../../data/gameData';
import { missing } from '../../utils/expedition';
import { formatDuration, formatDateTime } from '../../utils/time';
import { downloadCertificate } from '../../utils/certificate';
import { Icon } from './Icon';

// Keep the student's path visible and move keyboard focus to the next action.
export function ResultPanel({ game }: { game: Game }) {
  const { session, level, elapsedText, records } = game;
  const action = useRef<HTMLButtonElement>(null);
  const [exportState, setExportState] = useState<'idle' | 'drawing' | 'error'>('idle');
  const remaining = missing(session);

  useEffect(() => {
    action.current?.focus({ preventScroll: true });
  }, [session.screen]);

  async function save() {
    if (exportState === 'drawing') return;
    setExportState('drawing');
    try {
      await downloadCertificate(session);
      setExportState('idle');
    } catch {
      setExportState('error');
    }
  }

  if (session.screen === 'finished' && session.result) {
    const best = records[0];
    return (
      <section className="control-panel outcome complete" aria-label="완주 결과">
        <Icon name="openChest" size={99} />
        <p className="eyebrow">학교 탐험 완료</p>
        <h2>보물 5개를 다 찾았어요!</h2>
        <div className="finish-time">{elapsedText}</div>
        <p>{session.attempts}번 실행 · {best?.id === session.result.id ? '이 기기의 최고 기록' :
          `최고 기록 ${best ? formatDuration(best.durationMs) : elapsedText}`}</p>
        <p className="aside-note">{formatDateTime(session.result.completedAt)}</p>
        <div className="finish-actions">
          <button className="button button--primary" disabled={exportState === 'drawing'} ref={action} onClick={save}>
            <Icon name="download" />{exportState === 'drawing' ? '그리는 중' : '완주 인증서 저장'}
          </button>
          <button className="button button--subtle" onClick={game.restart}>한 번 더</button>
        </div>
        {exportState === 'error' && <p className="trouble">그림을 저장하지 못했어요. 한 번 더 눌러 봐요.</p>}
      </section>
    );
  }

  if (session.screen === 'review') {
    return (
      <section className="control-panel outcome recap" aria-label="남은 보물">
        <p className="eyebrow">다시 탐험해요</p>
        <h2>보물이 {remaining.length}개 남았어요</h2>
        <p>풀고 싶은 단계부터 골라요. 찾은 보물은 그대로예요.</p>
        <div className="pending">
          {remaining.map((id, index) => (
            <button className="button button--subtle" key={id} ref={index === 0 ? action : undefined}
              onClick={() => game.retry(id)}>
              <span className="order">{id}</span>{LEVELS[id - 1].label}<Icon name="next" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  const next = remaining.find(id => id > level.id && !session.skipped.includes(id));
  return (
    <section className="control-panel outcome found" aria-label="이번 단계 결과">
      <Icon name="openChest" size={104} />
      <p className="eyebrow">{level.id}단계 성공</p>
      <h2>보물을 찾았어요!</h2>
      <p>{level.label} · {session.moves.reduce((n, move) => n + (move.distanceCm ?? 0), 0)}cm 이동</p>
      <button className="button button--primary" ref={action} onClick={game.continue}>
        {next ? `${next}단계로` : '남은 보물 보기'}<Icon name="next" />
      </button>
    </section>
  );
}
