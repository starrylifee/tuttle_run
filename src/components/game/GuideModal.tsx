import { ModalShell } from './ModalShell';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GuideModal({ isOpen, onClose }: GuideModalProps) {
  return (
    <ModalShell
      isOpen={isOpen}
      eyebrow="학습 안내"
      title="이 순서대로 해 보세요"
      onClose={onClose}
      actions={
        <button className="button button--primary" onClick={onClose}>
          시작하기
        </button>
      }
    >
      <div className="modal-copy">
        <p>처음에는 아래 순서만 따라 하면 돼요.</p>
      </div>

      <div className="modal-steps">
        <article className="modal-step">
          <strong>1. 명령 고르기</strong>
          <p>먼저 이동할지, 보물을 잡을지 골라 주세요.</p>
        </article>
        <article className="modal-step">
          <strong>2. 방향과 거리 정하기</strong>
          <p>필요하면 회전 방향을 고르고, 이동 거리를 정수 cm로 넣어 주세요.</p>
        </article>
        <article className="modal-step">
          <strong>3. 스택 확인 후 실행하기</strong>
          <p>명령 순서를 확인한 뒤 실행하면 거북이가 그대로 움직여요.</p>
        </article>
      </div>
    <div role="navigation" aria-label="앱 운영 및 정책" data-apptteul-footer="" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '0 0.8em', margin: '0.6rem 0 0', color: '#485862', fontSize: '0.82rem', lineHeight: '1.45' }}>
        <span><a href="https://apptteul.vercel.app/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>앱뜰</a>의 교육용 앱</span>
        <a href="https://apptteul.vercel.app/policies/tuttle-run/privacy" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>개인정보 처리방침</a>
        <a href="https://apptteul.vercel.app/policies/tuttle-run/terms" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>이용약관</a>
    </div>
    </ModalShell>
  );
}
