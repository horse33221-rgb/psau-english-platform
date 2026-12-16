import { useEffect, useMemo, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { uploadFile } from '@/lib/db';
import type { Category, Course, Level, RequestAction } from '@/lib/types';
import { Modal, ModalBody } from './Modal';

interface RequestModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, string | number>) => Promise<void>;
  levels: Level[];
  categories: Category[];
  courses: Course[];
  defaultLevelId: string | null;
  defaultCourseId: string | null;
  submissionsEnabled: boolean;
}

const ACTIONS: { id: RequestAction; label: string }[] = [
  { id: 'add_resource', label: 'مشاركة تجميعة / ملف لمادة' },
  { id: 'delete_resource', label: 'طلب حذف تجميعة / ملف' },
  { id: 'edit_resource', label: 'طلب تعديل تجميعة قائمة' },
  { id: 'add_course', label: 'إضافة مادة جديدة لمستوى' },
  { id: 'delete_course', label: 'طلب حذف مادة' },
];

export function RequestModal({
  open, onClose, onSubmit, levels, categories, courses,
  defaultLevelId, defaultCourseId, submissionsEnabled,
}: RequestModalProps) {
  const [action, setAction] = useState<RequestAction>('add_resource');
  const [levelId, setLevelId] = useState(defaultLevelId ?? levels[0]?.id ?? '');
  const [courseId, setCourseId] = useState(defaultCourseId ?? '');
  const [categoryId, setCategoryId] = useState('collections');
  const [title, setTitle] = useState('');
  const [term, setTerm] = useState('');
  const [sourceType, setSourceType] = useState('رابط Drive');
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [sender, setSender] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (defaultLevelId) setLevelId(defaultLevelId);
      setCourseId(defaultCourseId ?? '');
    }
  }, [open, defaultLevelId, defaultCourseId]);

  const levelCourses = useMemo(() => courses.filter((c) => c.level_id === levelId), [courses, levelId]);

  if (!open) return null;

  if (!submissionsEnabled) {
    return (
      <Modal title="إرسال طلب للمشرفة" onClose={onClose} size="narrow">
        <ModalBody>
          <div className="hint-box">استقبال الطلبات والمشاركات متوقف حالياً بقرار من المشرفة.</div>
          <button type="button" className="btn btn-soft" onClick={onClose}>إغلاق</button>
        </ModalBody>
      </Modal>
    );
  }

  const needsCourse = action !== 'add_course' && action !== 'delete_course';
  const needsNewCourseFields = action === 'add_course';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let filePath = '';
      let fileName = '';
      let fileSize = 0;
      let fileType = '';
      if (file) {
        filePath = await uploadFile('pending-uploads', file);
        fileName = file.name;
        fileSize = file.size;
        fileType = file.type || file.name.split('.').pop() || '';
      }
      await onSubmit({
        action,
        level_id: levelId,
        course_id: courseId,
        target_resource_id: '',
        category_id: categoryId,
        title,
        term,
        source_type: file ? 'ملف مرفوع' : sourceType,
        url,
        content,
        sender,
        new_course_code: newCourseCode,
        new_course_title: newCourseTitle,
        file_path: filePath,
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType,
      });
      setTitle('');
      setUrl('');
      setContent('');
      setFile(null);
      setNewCourseCode('');
      setNewCourseTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الطلب');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="إرسال طلب أو مشاركة" onClose={onClose}>
      <ModalBody>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="hint-box">
            لا يُنشر الطلب مباشرة؛ يصل إلى صندوق طلبات المشرفة مع الملف المرفق لمراجعته واعتماده، وبعد الاعتماد يظهر في المقرر للجميع.
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">نوع الطلب *</label>
              <select className="field-select" value={action} onChange={(e) => setAction(e.target.value as RequestAction)}>
                {ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">المستوى *</label>
              <select className="field-select" value={levelId} onChange={(e) => { setLevelId(e.target.value); setCourseId(''); }}>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          {needsCourse && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label">المادة *</label>
                <select className="field-select" required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                  <option value="">اختاري المادة...</option>
                  {levelCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">الخانة *</label>
                <select className="field-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.filter((c) => !c.hidden).map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {needsNewCourseFields && (
            <div className="grid gap-3 rounded-2xl p-3 sm:grid-cols-2" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
              <div>
                <label className="field-label">رمز المادة المقترحة *</label>
                <input className="field-input" required value={newCourseCode} onChange={(e) => setNewCourseCode(e.target.value)} placeholder="مثال: 350 انجل" />
              </div>
              <div>
                <label className="field-label">اسم المادة المقترحة *</label>
                <input className="field-input" required value={newCourseTitle} onChange={(e) => setNewCourseTitle(e.target.value)} placeholder="مثال: علم اللغة الحاسوبي" />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">عنوان الطلب / التجميعة *</label>
              <input className="field-input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: تجميعات الميد الأول" />
            </div>
            <div>
              <label className="field-label">الفصل / السنة (اختياري)</label>
              <input className="field-input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="مثال: 1447هـ - الفصل الأول" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">نوع المصدر</label>
              <select className="field-select" value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                <option value="رابط Drive">رابط Drive</option>
                <option value="PDF">PDF</option>
                <option value="أسئلة نصية">أسئلة نصية</option>
              </select>
            </div>
            <div>
              <label className="field-label">رابط خارجي (اختياري)</label>
              <input type="url" dir="ltr" className="field-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className="field-label">ملف مرفق من جهازكِ (PDF, Word, PowerPoint, صور وغيرها)</label>
            <label className="btn btn-soft btn-sm w-full cursor-pointer">
              <Paperclip size={14} />
              <span>{file ? file.name : 'اختاري ملفاً للإرفاق'}</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*,.txt,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <button type="button" className="mt-1 inline-flex items-center gap-1 text-[0.78rem] font-extrabold text-red-600" onClick={() => setFile(null)}>
                <X size={12} /> إزالة الملف
              </button>
            )}
          </div>

          <div>
            <label className="field-label">محتوى / ملخص / تفاصيل الطلب</label>
            <textarea className="field-textarea" value={content} onChange={(e) => setContent(e.target.value)} placeholder="اكتبي الأسئلة أو الملخص أو سبب الطلب..." />
          </div>

          <div>
            <label className="field-label">اسم المساهِمة (اختياري)</label>
            <input className="field-input" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="مثال: سارة — المستوى السادس" />
          </div>

          {error && <div className="error-text">{error}</div>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-soft">إلغاء</button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? 'جارٍ الإرسال...' : 'إرسال للمشرفة'}
            </button>
          </div>
        </form>
      </ModalBody>
    </Modal>
  );
}
