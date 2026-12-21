import type { GameRecord } from '../../types/game';
import { formatDateTime, formatDuration } from '../../utils/time';
import { Icon } from './Icon';
import { ModalShell } from './ModalShell';

function Times({ entries }: { entries: GameRecord[] }) {
  return <ol className="time-list">
    {entries.map((r, index) => (
      <li key={r.id}>
        <span>{index === 0 && <Icon name="trophy" size={22} />}{index + 1}위</span>
        <strong>{formatDuration(r.durationMs)}</strong>
        <small>{formatDateTime(r.completedAt)}</small>
      </li>
    ))}
  </ol>;
}

export function RecordsModal({ records, previous, writable, onClose }: {
  records: GameRecord[]; previous: GameRecord[]; writable: boolean; onClose: () => void;
}) {
  return (
    <ModalShell isOpen title="완주 기록" eyebrow="이 기기의 기록" onClose={onClose}>
      {records.length ? <Times entries={records} /> : <p>보물 5개를 모두 찾으면 여기에 시간이 남아요.</p>}
      {previous.length > 0 && (
        <details>
          <summary>이전 버전 기록 {previous.length}개</summary>
          <p>예전에는 건너뛴 단계도 포함했어요.</p>
          <Times entries={previous} />
        </details>
      )}
      <p className="aside-note">{writable ? '이 브라우저에 가장 빠른 기록 8개까지 저장해요.' : '현재 창을 닫으면 새 기록이 사라져요.'}</p>
    </ModalShell>
  );
}
