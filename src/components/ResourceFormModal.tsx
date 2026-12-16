import { useEffect, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { publicFileUrl, supabase, uploadFile } from '@/lib/db';
import type { Category, Course, Resource } from '@/lib/types';
import { Modal, ModalBody } from './Modal';

interface ResourceFormModalProps {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  categories: Category[];
  initial: Resource | null;
  defaultCourseId?: string | null;
  onSaved: (r: Resource) => void;
}

export function ResourceFormModal({
  open, onClose, courses, categories, initial, defaultCourseId, onSaved,
}: ResourceFormModalProps) {
  const [courseId, setCourseId] = useState(initial?.course_id ?? defaultCourseId ?? courses[0]?.id ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? 'collections');
  const [term, setTerm] = useState(initial?.term ?? '');
  const [sourceType, setSourceType] = useState(initial?.source_type ?? 'رابط Drive');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [contributor, setContributor] = useState(initial?.contributor ?? '');
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCourseId(initial?.course_id ?? defaultCourseId ?? courses[0]?.id ?? '');
      setTitle(initial?.title ?? '');
      setCategoryId(initial?.category_id ?? 'collections');
      setTerm(initial?.term ?? '');
      setSourceType(initial?.source_type ?? 'رابط Drive');
      setUrl(initial?.url ?? '');
      setContent(initial?.content ?? '');
      setContributor(initial?.contributor ?? '');
      setPinned(initial?.pinned ?? false);
      setFile(null);
      setError(null);
    }
  }, [open, initial, defaultCourseId, courses]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let filePath = initial?.file_path ?? '';
      let fileName = initial?.file_name ?? '';
      let fileSize = initial?.file_size ?? 0;
      let fileType = initial?.file_type ?? '';
      if (file) {
        filePath = await uploadFile('course-files', file);
        fileName = file.name;
        fileSize = file.size;
        fileType = file.type || file.name.split('.').pop() || '';
      }
      const payload = {
        course_id: courseId,
        title,
        category_id: categoryId,
        term,
        source_type: file ? 'ملف مرفوع' : sourceType,
        url,
        content,
        contributor,
        pinned,
        file_path: filePath,
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType,
      };
      const { data, error: dbError } = initial
        ? await supabase.from('resources').update(payload).eq('id', initial.id).select().single()
        : await supabase.from('resources').insert(payload).select().single();
      if (dbError) throw new Error(dbError.message);
      onSaved(data as unknown as Resource);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={initial ? 'تعديل ملف / تجميعة' : 'إضافة ملف / تجميعة'} onClose={onClose}>
      <ModalBody>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">المقرر *</label>
              <select className="field-select" required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                {courses.map((c) => (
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">عنوان التجميعة *</label>
              <input className="field-input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: تجميعات الميد 1447هـ" />
            </div>
            <div>
              <label className="field-label">الفصل / السنة (اختياري)</label>
              <input className="field-input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="مثال: 1447هـ - الفصل الأول" />
            </div>
          </div>

          <div>
            <label className="field-label">رفع ملف من الجهاز (PDF, Word, PowerPoint, صور وغيرها)</label>
            <label className="btn btn-soft btn-sm w-full cursor-pointer">
              <Paperclip size={14} />
              <span>{file ? file.name : initial?.file_name ? `الملف الحالي: ${initial.file_name}` : 'اختاري ملفاً (يُرفع ويُنشر للجميع)'}</span>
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
            {initial?.file_path && !file && (
              <a href={publicFileUrl('course-files', initial.file_path)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[0.78rem] font-extrabold underline" style={{ color: 'var(--primary)' }}>
                فتح الملف المنشور حالياً
              </a>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">رابط خارجي (اختياري)</label>
              <input type="url" dir="ltr" className="field-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="field-label">نوع المصدر</label>
              <select className="field-select" value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                <option value="رابط Drive">رابط Drive</option>
                <option value="PDF">PDF</option>
                <option value="أسئلة نصية">أسئلة نصية</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">المحتوى / الملخص / الأسئلة</label>
            <textarea className="field-textarea" style={{ minHeight: 110 }} value={content} onChange={(e) => setContent(e.target.value)} />
          </div>

          <div>
            <label className="field-label">اسم المساهِمة (اختياري)</label>
            <input className="field-input" value={contributor} onChange={(e) => setContributor(e.target.value)} placeholder="مثال: سارة — المستوى السادس" />
          </div>

          <label className="flex items-center gap-2 text-[0.85rem] font-extrabold">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            <span>تثبيت التجميعة في مقدمة المقرر</span>
          </label>

          {error && <div className="error-text">{error}</div>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-soft">إلغاء</button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? 'جارٍ الحفظ...' : 'حفظ ونشر'}
            </button>
          </div>
        </form>
      </ModalBody>
    </Modal>
  );
}

