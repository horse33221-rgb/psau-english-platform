import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Modal, ModalBody } from './Modal';

interface AuthModalProps {
  open: boolean;
  mode: 'signin' | 'signup';
  onModeChange: (m: 'signin' | 'signup') => void;
  onClose: () => void;
}

export function AuthModal({ open, mode, onModeChange, onClose }: AuthModalProps) {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = mode === 'signin' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
    setEmail('');
    setPassword('');
  };

  return (
    <Modal title={mode === 'signin' ? 'تسجيل دخول الطالبات' : 'إنشاء حساب جديد'} onClose={onClose} size="narrow">
      <ModalBody>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div>
            <label className="field-label">البريد الإلكتروني *</label>
            <input type="email" dir="ltr" required className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div>
            <label className="field-label">كلمة المرور *</label>
            <input type="password" required minLength={6} className="field-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6 أحرف فأكثر" />
          </div>
          {error && <div className="error-text">{error}</div>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? 'جارٍ التنفيذ...' : mode === 'signin' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
          </button>
          <button type="button" className="text-[0.82rem] font-extrabold underline" style={{ color: 'var(--primary)' }} onClick={() => onModeChange(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'ليس لديكِ حساب؟ إنشاء حساب جديد' : 'لديكِ حساب؟ تسجيل الدخول'}
          </button>
        </form>
      </ModalBody>
    </Modal>
  );
}
