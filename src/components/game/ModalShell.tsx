import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  actions?: ReactNode;
  size?: 'regular' | 'wide';
}

export function ModalShell({ isOpen, onClose, title, eyebrow, children, actions, size }: Props) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !isOpen) return;
    node.showModal();
    node.querySelector('input')?.focus();
    return () => node.close();
  }, [isOpen]);
  if (!isOpen) return null;
  return (
    <dialog ref={ref} className="modal-backdrop" aria-labelledby={titleId}
      onCancel={event => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <div className={`modal-card ${size === 'wide' ? 'modal-card--wide' : ''}`}>
        <div className="modal-title">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="icon-button">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </dialog>
  );
}
