import type { LevelConfig } from '../../types/game';
import { formatCommandLabel } from '../../utils/commands';
import { ModalShell } from './ModalShell';
import { Icon } from './Icon';

export function StageSolutionModal({ level, retry, skip }: {
  level: LevelConfig; retry: () => void; skip: () => void;
}) {
  return (
    <ModalShell isOpen onClose={retry} title={level.label} eyebrow={`${level.id}단계 풀이 예시`}
      actions={<>
        <button className="button button--subtle" onClick={skip}>나중에 풀기</button>
        <button className="button button--primary" onClick={retry}>직접 해 보기</button>
      </>}>
      <ol className="solution-list">
        {level.solution.map((c, i) => (
          <li key={i}><span className="order">{i + 1}</span>
            <Icon name={c.type === 'catch' ? 'chest' : c.rotation === 'none' ? 'straight' : c.rotation} size={30} />
            {formatCommandLabel(c)}
          </li>
        ))}
      </ol>
      <p>직접 길을 만들어 실행하면 보물을 얻어요. 나중에 풀어도 괜찮아요.</p>
    </ModalShell>
  );
}
