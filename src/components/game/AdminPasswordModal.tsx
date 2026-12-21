import { useEffect, useState } from 'react';
import { ModalShell } from './ModalShell';

const ADMIN_PASSWORD = 'shindap';

interface AdminPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminPasswordModal({
  isOpen,
  onClose,
  onSuccess,
}: AdminPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setPassword('');
    setErrorMessage('');
  }, [isOpen]);

  function handleSubmit() {
    if (password === ADMIN_PASSWORD) {
      setPassword('');
      setErrorMessage('');
      onSuccess();
      return;
    }

    setErrorMessage('비밀번호가 맞지 않아요.');
  }

  return (
    <ModalShell
      isOpen={isOpen}
      eyebrow="선생님 확인"
      title="풀이 예시를 볼까요?"
      onClose={onClose}
      actions={
        <>
          <button className="button button--subtle" onClick={onClose}>
            돌아가기
          </button>
          <button className="button button--primary" onClick={handleSubmit}>
            정답 보기
          </button>
        </>
      }
    >
      <div className="modal-copy">
        <p>선생님이 열어 주세요. 풀이를 보면 지금 만든 길이 지워져요.</p>
      </div>

      <label className="field password-modal__field">
        <span>관리자 비밀번호</span>
        <input
          type="password"
          value={password}
          autoComplete="off"
          autoFocus
          onChange={(event) => {
            setPassword(event.target.value);
            if (errorMessage) {
              setErrorMessage('');
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              handleSubmit();
            }
          }}
        />
      </label>

      {errorMessage ? <p role="alert" className="password-modal__error">{errorMessage}</p> : null}
    </ModalShell>
  );
}
