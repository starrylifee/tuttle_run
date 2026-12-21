import { Icon } from './Icon';
import { ModalShell } from './ModalShell';

export function GuideModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell isOpen eyebrow="놀이 방법" title="교문에서 출발해요" onClose={onClose}
      actions={<button className="button button--primary" onClick={onClose}>지도로 돌아가기</button>}>
      <ol className="guide">
        <li><Icon name="turtle" size={56} />
          <div><strong>거북이의 머리가 앞이에요</strong>
            <p>왼쪽이나 오른쪽을 누르면 90° 돌아요. 점선으로 갈 길을 살펴봐요.</p></div></li>
        <li><Icon name="right" size={38} />
          <div><strong>한 칸은 1cm예요</strong>
            <p>이름이 적힌 곳을 피해요. 더 꺾으려면 ‘이동 추가’를 눌러요.</p></div></li>
        <li><Icon name="chest" size={46} />
          <div><strong>노란 원 안에 멈춰요</strong>
            <p>마지막에 거북이가 보물을 잡아요. ‘실행하기’를 누를 때마다 교문에서 출발해요.</p></div></li>
      </ol>
      <p className="aside-note">처음 실행할 때부터 시간을 재요. 건너뛴 단계도 직접 풀면 완주할 수 있어요.</p>
      <div role="navigation" aria-label="앱 운영 및 정책" data-apptteul-footer="" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '0 0.8em', margin: '0.6rem 0 0', color: '#485862', fontSize: '0.82rem', lineHeight: '1.45' }}>
        <span><a href="https://apptteul.vercel.app/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>앱뜰</a>의 교육용 앱</span>
        <a href="https://apptteul.vercel.app/policies/tuttle-run/privacy" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>개인정보 처리방침</a>
        <a href="https://apptteul.vercel.app/policies/tuttle-run/terms" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: '0.16em', color: 'inherit', display: 'inline-block', padding: '0.3em 0' }}>이용약관</a>
    </div>
    </ModalShell>
  );
}
