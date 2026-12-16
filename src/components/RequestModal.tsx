import { useEffect, useMemo, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { supabase, uploadFile } from '@/lib/db';
import type { Category, Course, Level, RequestAction } from '@/lib/types';
import { Modal, ModalBody } from './Modal';

interface RequestModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit?: (payload: Record<string, string | number>) => Promise<void> | void;
  levels: Level[];
  categories: Category[];
  courses: Course[];
  defaultLevelId: string | null;
  defaultCourseId: string | null;
  submissionsEnabled: boolean;
}

const EXAM_TYPES = ['فاينل', 'مد', 'كويز', 'تجميعات', 'ملخصات', 'أخرى'];

function getCourseDisplayName(course: Course): string {
  const courseObj = course as unknown as Record<string, unknown>;
  const name =
    course.title ||
    (typeof courseObj.name === 'string' ? courseObj.name : '') ||
    (typeof courseObj.course_name === 'string' ? courseObj.course_name : '') ||
    (typeof courseObj.label === 'string' ? courseObj.label : '');

  return name ? `${course.code} — ${name}` : course.code;
}

function withLimit<T>(promiseLike: PromiseLike<T>, ms: number, fallbackMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(fallbackMessage));
      }
    }, ms);

    Promise.resolve(promiseLike).then(
      (value) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(value);
        }
      },
      (err) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          reject(err);
        }
      },
    );
  });
}

async function insertRequestDirect(payload: Record<string, string | number>) {
  const reqType = String(payload.action || 'add_resource');
  const summaryText = String(payload.details || payload.title || reqType);

  const candidateRow: Record<string, unknown> = {
    request_type: reqType,
    action: reqType,
    level_id: payload.level_id || null,
    level_name: payload.level_name || 'المستوى الأول',
    course_id: payload.course_id || null,
    course_code: String(payload.course_code ?? ''),
    course_name: payload.course_name || '',
    category_id: payload.category_id || null,
    category_name: payload.category_name || '',
    title: payload.title,
    details: summaryText,
    content: summaryText,
    term: payload.term,
    year: payload.term,
    source_type: payload.source_type,
    file_path: payload.file_path || null,
    file_name: payload.file_name || null,
    file_size: payload.file_size || 0,
    file_type: payload.file_type || null,
    status: 'pending',
  };

  Object.keys(candidateRow).forEach((key) => {
    if (candidateRow[key] === '') {
      candidateRow[key] = null;
    }
  });

  if (!candidateRow.title) candidateRow.title = summaryText;
  if (!candidateRow.details) candidateRow.details = summaryText;
  if (!candidateRow.request_type) candidateRow.request_type = 'add_resource';

  for (let attempt = 0; attempt < 20; attempt++) {
    const { error } = await withLimit(
      supabase.from('requests').insert(candidateRow),
      10000,
      'انتهت مهلة حفظ الطلب؛ تحققي من الاتصال بقاعدة البيانات.',
    );
    if (!error) return;

    const msg = String(error.message || '');
    const missingColMatch = msg.match(/Could not find the '([^']+)' column/);
    if (missingColMatch && missingColMatch[1] && missingColMatch[1] in candidateRow) {
      delete candidateRow[missingColMatch[1]];
      continue;
    }

    const notNullMatch = msg.match(/null value in column "([^"]+)"/);
    if (notNullMatch && notNullMatch[1] && notNullMatch[1] in candidateRow) {
      candidateRow[notNullMatch[1]] = summaryText;
      continue;
    }

    throw new Error(msg || 'تعذر حفظ الطلب في قاعدة البيانات.');
  }
}

export function RequestModal({
  open,
  onClose,
  onSubmit,
  levels,
  categories,
  courses,
  defaultLevelId,
  defaultCourseId,
  submissionsEnabled,
}: RequestModalProps) {
  const visibleCategories = useMemo(
    () => categories.filter((c) => !c.hidden),
    [categories],
  );

  const initialLevelId = useMemo(() => {
    if (defaultLevelId) return defaultLevelId;
    if (defaultCourseId) {
      const found = courses.find((c) => c.id === defaultCourseId);
      if (found?.level_id) return found.level_id;
    }
    return levels[0]?.id ?? '';
  }, [defaultLevelId, defaultCourseId, courses, levels]);

  const [examType, setExamType] = useState<string>(EXAM_TYPES[0]);
  const [levelId, setLevelId] = useState<string>(initialLevelId);
  const [courseId, setCourseId] = useState<string>(defaultCourseId ?? '');
  const [term, setTerm] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setExamType(EXAM_TYPES[0]);
      setLevelId(initialLevelId);
      setCourseId(defaultCourseId ?? '');
      setTerm('');
      setFile(null);
      setError(null);
      setBusy(false);
    }
  }, [open, initialLevelId, defaultCourseId]);

  const levelCourses = useMemo(
    () => courses.filter((c) => c.level_id === levelId),
    [courses, levelId],
  );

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

  const resolveCategory = () => {
    const matched = visibleCategories.find((c) => c.label?.includes(examType));
    const chosen = matched ?? visibleCategories[0];
    return {
      id: chosen?.id ?? '',
      name: chosen?.label ?? examType,
    };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      let filePath = '';
      let fileName = '';
      let fileSize = 0;
      let fileType = '';

      if (file) {
        fileName = file.name;
        fileSize = file.size;
        fileType = file.type || file.name.split('.').pop() || '';
        try {
          filePath = await withLimit(
            uploadFile('pending-uploads', file),
            10000,
            'تعذر رفع الملف خلال المهلة المحددة.',
          );
        } catch {
          filePath = '';
        }
      }

      const chosenCourse =
        courses.find((c) => c.id === courseId) ?? levelCourses[0] ?? courses[0];
      const resolvedLevelId = levelId || chosenCourse?.level_id || levels[0]?.id || '';
      const chosenLevel = levels.find((l) => l.id === resolvedLevelId) ?? levels[0];
      const resolvedLevelName = chosenLevel?.name || 'المستوى الأول';
      const resolvedCourseId = courseId || chosenCourse?.id || '';
      const category = resolveCategory();
      const action: RequestAction = 'add_resource';
      const cleanTerm = term.trim();
      const courseLabel = chosenCourse ? getCourseDisplayName(chosenCourse) : '';
      const generatedTitle = [examType, courseLabel, cleanTerm]
        .filter(Boolean)
        .join(' - ');

      const payload: Record<string, string | number> = {
        action,
        level_id: resolvedLevelId,
        level_name: resolvedLevelName,
        course_id: resolvedCourseId,
        course_code: chosenCourse?.code ?? '',
        course_name: courseLabel,
        target_resource_id: '',
        category_id: category.id,
        category_name: category.name,
        title: generatedTitle || examType,
        details: generatedTitle || examType,
        term: cleanTerm,
        source_type: file ? 'ملف مرفوع' : examType,
        url: '',
        content: generatedTitle || examType,
        sender: '',
        new_course_code: '',
        new_course_title: '',
        file_path: filePath,
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType,
      };

      await insertRequestDirect(payload);

      if (onSubmit) {
        try {
          await withLimit(Promise.resolve(onSubmit(payload)), 5000, 'تحديث الواجهة');
        } catch {
          // تم الحفظ بنجاح
        }
      }

      setTerm('');
      setFile(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الطلب، جرّبي مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="إرسال ملف أو مشاركة" onClose={onClose} size="narrow">
      <ModalBody>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div>
            <label className="field-label">النوع *</label>
            <select
              className="field-select"
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
            >
              {EXAM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">المستوى *</label>
              <select
                className="field-select"
                value={levelId}
                onChange={(e) => {
                  setLevelId(e.target.value);
                  setCourseId('');
                }}
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">المادة *</label>
              <select
                className="field-select"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
              >
                <option value="">اختاري المادة...</option>
                {levelCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCourseDisplayName(c)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">السنة *</label>
            <input
              type="text"
              className="field-input"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="مثال: 1447هـ أو 2026"
            />
          </div>

          <div>
            <label className="field-label">الملف (PDF، Word، صورة وغيرها)</label>
            <label className="btn btn-soft btn-sm w-full cursor-pointer">
              <Paperclip size={14} />
              <span>{file ? file.name : 'اختاري ملفاً من جهازكِ'}</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*,.txt,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <button
                type="button"
                className="mt-1 inline-flex items-center gap-1 text-[0.78rem] font-extrabold text-red-600"
                onClick={() => setFile(null)}
              >
                <X size={12} /> إزالة الملف
              </button>
            )}
          </div>

          {error && <div className="error-text">{error}</div>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn btn-soft">
              إلغاء
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? 'جارٍ الإرسال...' : 'إرسال للمشرفة'}
            </button>
          </div>
        </form>
      </ModalBody>
    </Modal>
  );
}
