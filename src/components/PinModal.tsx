import { useState } from 'react';
import { Modal, ModalBody } from './Modal';

interface PinModalProps {
  open: boolean;
  onClose: () => void;
  onVerify: (pin: string) => boolean;
}

export function PinModal({ open, onClose, onVerify }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onVerify(pin)) {
      setPin('');
      setError(false);
    } else {
      setError(true);
    }
  };

  return (
    <Modal title="دخول وضع المشرفة" onClose={onClose} size="narrow">
      <ModalBody>
        <form onSubmit={submit} className="flex flex-col gap-3 text-center">
          <p className="text-[0.86rem]" style={{ color: 'var(--muted)' }}>
            أدخلي الرمز السري للوصول إلى كافة صلاحيات المشرفة.
          </p>
          <input
            type="password"
            inputMode="numeric"
            required
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError(false);
            }}
            placeholder="••••"
            className="field-input text-center text-2xl font-black tracking-[8px]"
          />
          {error && <div className="error-text">الرمز السري غير صحيح، حاولي مرة أخرى.</div>}
          <div className="hint-box">
            الرمز الافتراضي: 1234 (يمكنكِ تغييره بعد الدخول من لوحة التحكم).
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn btn-soft flex-1">
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              دخول
            </button>
          </div>
        </form>
      </ModalBody>
    </Modal>
  );
}
