import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'narrow' | 'normal' | 'wide';
}

export function Modal({ title, onClose, children, size = 'normal' }: ModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-box ${size === 'normal' ? '' : size}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="text-[1.05rem] font-black">{title}</h3>
          <button type="button" onClick={onClose} className="modal-close" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ModalBody({ children }: { children: ReactNode }) {
  return <div className="modal-body">{children}</div>;
}
