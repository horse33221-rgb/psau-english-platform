import { useEffect, useState } from 'react';
import { ExternalLink, Paperclip, Trash2 } from 'lucide-react';
import { publicFileUrl } from '@/lib/db';
import type {
  AccessConfig, Appearance, Branding, Category, Course, FieldsConfig,
  Level, RequestStatus, Resource, StudentRequest,
} from '@/lib/types';
import { Modal, ModalBody } from './Modal';
import { ResourceFormModal } from './ResourceFormModal';

export type StudioTab = 'requests' | 'switches' | 'levels' | 'categories' | 'fields' | 'appearance' | 'branding';

interface StudioModalProps {
  open: boolean;
  onClose: () => void;
  tab: StudioTab;
  onTabChange: (t: StudioTab) => void;
  requests: StudentRequest[];
  levels: Level[];
  categories: Category[];
  courses: Course[];
  resources: Resource[];
  branding: Branding;
  appearance: Appearance;
  access: AccessConfig;
  fields: FieldsConfig;
  adminPin?: string;
  onSavePin?: (pin: string) => void;
  onApproveRequest: (r: StudentRequest, targetCourseId: string, targetCategory: string) => Promise<void>;
  onRejectRequest: (id: string) => Promise<void>;
  onDeleteRequest: (id: string) => Promise<void>;
  onSaveBranding: (b: Branding) => void;
  onSaveAppearance: (a: Appearance) => void;
  onSaveAccess: (a: AccessConfig) => void;
  onSaveFields: (f: FieldsConfig) => void;
  onAddLevel: (name: string, type: 'mandatory' | 'elective') => Promise<void>;
  onDeleteLevel: (id: string) => Promise<void>;
  onAddCategory: (label: string) => Promise<void>;
  onUpdateCategory: (id: string, label: string, hidden: boolean) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onDeleteCourse: (id: string) => Promise<void>;
  onUpdateCourse: (id: string, code: string, title: string) => Promise<void>;
  onEditResource: (r: Resource) => void;
  onTogglePinResource: (r: Resource) => Promise<void>;
  onDeleteResource: (id: string) => Promise<void>;
}

const TABS: { id: StudioTab; label: string }[] = [
  { id: 'requests', label: 'طلبات الطالبات' },
  { id: 'switches', label: 'مفاتيح التشغيل' },
  { id: 'levels', label: 'المستويات والمقررات' },
  { id: 'categories', label: 'الخانات' },
  { id: 'fields', label: 'إدارة الحقول' },
  { id: 'appearance', label: 'الألوان والخطوط' },
  { id: 'branding', label: 'الهوية والنصوص' },
];

export function StudioModal(props: StudioModalProps) {
  const {
    open, onClose, tab, onTabChange, requests, levels, categories, courses, resources,
    branding, appearance, access, fields, adminPin, onSavePin,
    onApproveRequest, onRejectRequest, onDeleteRequest,
    onSaveBranding, onSaveAppearance, onSaveAccess, onSaveFields,
    onAddLevel, onDeleteLevel, onAddCategory, onUpdateCategory, onDeleteCategory,
    onDeleteCourse, onUpdateCourse, onEditResource, onTogglePinResource, onDeleteResource,
  } = props;

  const [brandingForm, setBrandingForm] = useState(branding);
  const [appearanceForm, setAppearanceForm] = useState(appearance);
  const [accessForm, setAccessForm] = useState(access);
  const [fieldsForm, setFieldsForm] = useState(fields);
  const [pinForm, setPinForm] = useState(adminPin ?? '1234');
  const [reqFilter, setReqFilter] = useState<RequestStatus>('pending');
  const [newLevelName, setNewLevelName] = useState('');
  const [newLevelType, setNewLevelType] = useState<'mandatory' | 'elective'>('mandatory');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => setBrandingForm(branding), [branding]);
  useEffect(() => setAppearanceForm(appearance), [appearance]);
  useEffect(() => setAccessForm(access), [access]);
  useEffect(() => setFieldsForm(fields), [fields]);
  useEffect(() => setPinForm(adminPin ?? '1234'), [adminPin]);
  useEffect(() => {
    setActionError(null);
  }, [open, tab, reqFilter]);

  if (!open) return null;

  const pending = requests.filter((r) => r.status === 'pending');
  const filtered = requests.filter((r) => r.status === reqFilter);

  return (
    <Modal title="لوحة تحكم المشرفة" onClose={onClose} size="wide">
      <div className="flex gap-2 overflow-x-auto border-b px-4 py-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => onTabChange(t.id)} className={`pill-btn ${tab === t.id ? 'active' : ''}`}>
            {t.label}
            {t.id === 'requests' && pending.length > 0 && <span className="badge-count mr-1">{pending.length}</span>}
          </button>
        ))}
      </div>

      <ModalBody>
        {tab === 'requests' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {(['pending', 'approved', 'rejected'] as RequestStatus[]).map((s) => (
                <button key={s} type="button" className={`pill-btn ${reqFilter === s ? 'active' : ''}`} onClick={() => setReqFilter(s)}>
                  {s === 'pending' ? 'المعلقة' : s === 'approved' ? 'المعتمدة' : 'المرفوضة'}
                </button>
              ))}
            </div>

            {actionError && <div className="error-text">{actionError}</div>}

            {filtered.length === 0 && <div className="empty-state py-8">لا توجد طلبات في هذه الحالة.</div>}
            {filtered.map((r) => (
              <div key={r.id} className="request-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[0.95rem]">{r.title}</strong>
                  <span className="tag-chip">
                    {r.source_type === 'payment' ? 'إثبات تحويل رسوم' :
                     r.action === 'add_resource' ? 'مشاركة تجميعة' :
                     r.action === 'delete_resource' ? 'حذف تجميعة' :
                     r.action === 'edit_resource' ? 'تعديل تجميعة' :
                     r.action === 'add_course' ? 'إضافة مادة' : 'حذف مادة'}
                  </span>
                </div>
                <div className="request-content-box">
                  {levels.find((l) => l.id === r.level_id)?.name ?? '—'}
                  {r.course_id && courses.find((c) => c.id === r.course_id) && (
                    <> • {courses.find((c) => c.id === r.course_id)!.code} {courses.find((c) => c.id === r.course_id)!.title}</>
                  )}
                  {r.category_id && <> • {categories.find((c) => c.id === r.category_id)?.label}</>}
                </div>
                {r.new_course_code && <div className="text-[0.84rem]">مادة مقترحة: {r.new_course_code} — {r.new_course_title}</div>}
                {r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="inline-flex items-center gap-1 break-all text-[0.82rem] underline" style={{ color: 'var(--primary)' }}>
                    {r.url} <ExternalLink size={12} />
                  </a>
                )}
                {r.file_path && (
                  <a href={publicFileUrl('pending-uploads', r.file_path)} target="_blank" rel="noopener noreferrer" className="btn btn-soft btn-sm self-start">
                    <Paperclip size={13} />
                    <span>معاينة الملف المرفق: {r.file_name || 'ملف'}</span>
                  </a>
                )}
                {r.content && <div className="request-content-box">{r.content}</div>}
                {r.sender && <div className="text-[0.78rem]" style={{ color: 'var(--muted)' }}>من: {r.sender}</div>}
                {r.status === 'pending' && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => onDeleteRequest(r.id)}>
                      <Trash2 size={13} /> حذف
                    </button>
                    <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => onRejectRequest(r.id)}>رفض</button>
                    {r.source_type !== 'payment' && (
                      <button
                        type="button"
                        disabled={approvingId === r.id}
                        className="btn btn-primary btn-sm"
                        onClick={async () => {
                          setActionError(null);
                          const target =
                            r.course_id ||
                            courses.find((c) => c.level_id === r.level_id)?.id ||
                            courses[0]?.id ||
                            '';
                          if (!target) {
                            setActionError('تعذر تحديد المقرر؛ تأكدي من وجود مادة في هذا المستوى.');
                            return;
                          }
                          const validCat =
                            categories.find((c) => c.id === r.category_id)?.id ||
                            categories.find((c) => !c.hidden)?.id ||
                            categories[0]?.id ||
                            'collections';

                          setApprovingId(r.id);
                          try {
                            await onApproveRequest(r, target, validCat);
                          } catch (err) {
                            setActionError(
                              err instanceof Error ? err.message : 'تعذر اعتماد الطلب ونشره في المقرر.',
                            );
                          } finally {
                            setApprovingId(null);
                          }
                        }}
                      >
                        {approvingId === r.id ? 'جارٍ الاعتماد...' : 'اعتماد ونشر في المقرر'}
                      </button>
                    )}
                    {r.source_type === 'payment' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onRejectRequest(r.id)}
                      >
                        تأكيد المراجعة
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'switches' && (
          <div className="flex flex-col gap-3">
            <div className="hint-box">كل مفتاح يُحفظ مباشرة في قاعدة البيانات ويُطبق فوراً على الموقع للجميع.</div>

            <label className="flex items-center gap-2 font-extrabold">
              <input
                type="checkbox"
                checked={Boolean(accessForm.feesEnabled)}
                onChange={(e) => setAccessForm({ ...accessForm, feesEnabled: e.target.checked })}
              />
              <span>تفعيل نظام الرسوم على التحميل والتصفح (أوقفيه لجعلها مجانية للكل)</span>
            </label>
            {accessForm.feesEnabled && (
              <div className="grid gap-3 rounded-2xl p-3 sm:grid-cols-2" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <div>
                  <label className="field-label">قيمة الرسوم</label>
                  <input
                    className="field-input"
                    value={accessForm.feeAmount ?? ''}
                    onChange={(e) => setAccessForm({ ...accessForm, feeAmount: e.target.value })}
                    placeholder="25 ريال"
                  />
                </div>
                <div>
                  <label className="field-label">اسم المستفيد</label>
                  <input
                    className="field-input"
                    value={accessForm.bankHolder ?? ''}
                    onChange={(e) => setAccessForm({ ...accessForm, bankHolder: e.target.value })}
                    placeholder="اسم صاحبة الحساب"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">رقم الحساب أو الآيبان</label>
                  <input
                    dir="ltr"
                    className="field-input"
                    value={accessForm.bankAccount ?? ''}
                    onChange={(e) => setAccessForm({ ...accessForm, bankAccount: e.target.value })}
                    placeholder="SA00 0000 0000 0000 0000 0000"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">تعليمات التحويل للطالبات</label>
                  <input
                    className="field-input"
                    value={accessForm.feeInstructions ?? ''}
                    onChange={(e) => setAccessForm({ ...accessForm, feeInstructions: e.target.value })}
                    placeholder="حوّلي المبلغ ثم أرسلي اسم المحوّلة ورقم المرجع أو الإيصال"
                  />
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 font-extrabold">
              <input type="checkbox" checked={Boolean(accessForm.authEnabled)} onChange={(e) => setAccessForm({ ...accessForm, authEnabled: e.target.checked })} />
              <span>إلزام تسجيل دخول الطالبات (Supabase Auth)</span>
            </label>

            <label className="flex items-center gap-2 font-extrabold">
              <input type="checkbox" checked={Boolean(accessForm.openDownloads)} onChange={(e) => setAccessForm({ ...accessForm, openDownloads: e.target.checked })} />
              <span>فتح وتحميل الملفات متاح للجميع</span>
            </label>

            <label className="flex items-center gap-2 font-extrabold">
              <input type="checkbox" checked={Boolean(accessForm.submissionsEnabled)} onChange={(e) => setAccessForm({ ...accessForm, submissionsEnabled: e.target.checked })} />
              <span>استقبال طلبات ومشاركات الطالبات</span>
            </label>

            {onSavePin && (
              <div className="mt-2 flex flex-wrap items-end gap-2 rounded-2xl border p-3" style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                <div className="min-w-[160px] flex-1">
                  <label className="field-label">رمز دخول المشرفة (PIN)</label>
                  <input
                    type="text"
                    className="field-input"
                    value={pinForm}
                    onChange={(e) => setPinForm(e.target.value)}
                    placeholder="مثال: 4829"
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => {
                    const clean = pinForm.trim();
                    if (clean) onSavePin(clean);
                  }}
                >
                  تحديث الرمز
                </button>
              </div>
            )}

            <div className="flex justify-end">
              <button type="button" className="btn btn-primary" onClick={() => onSaveAccess(accessForm)}>حفظ المفاتيح</button>
            </div>
          </div>
        )}

        {tab === 'levels' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <input className="field-input min-w-[180px] flex-1" placeholder="اسم مستوى أو قسم جديد..." value={newLevelName} onChange={(e) => setNewLevelName(e.target.value)} />
              <select className="field-select w-auto" value={newLevelType} onChange={(e) => setNewLevelType(e.target.value as 'mandatory' | 'elective')}>
                <option value="mandatory">مستوى دراسي</option>
                <option value="elective">مواد اختيارية</option>
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { if (newLevelName.trim()) { onAddLevel(newLevelName.trim(), newLevelType); setNewLevelName(''); } }}>
                + إضافة
              </button>
            </div>
            {levels.map((l) => (
              <div key={l.id} className="rounded-2xl border p-3" style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <strong className="text-[0.9rem]">{l.name}</strong>
                    <span className="tag-chip">{l.type === 'elective' ? 'اختياري' : 'مستوى دراسي'}</span>
                  </div>
                  <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => { if (window.confirm(`تأكيد حذف "${l.name}" وكل مقرراته؟`)) onDeleteLevel(l.id); }}>حذف</button>
                </div>
                <div className="mt-2 flex flex-col gap-1.5">
                  {courses.filter((c) => c.level_id === l.id).map((c) => (
                    <div key={c.id} className="list-row-card" style={{ background: 'var(--card)' }}>
                      <span className="text-[0.85rem] font-bold">{c.code} — {c.title}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => {
                            const code = window.prompt('رمز المادة:', c.code);
                            if (!code) return;
                            const title = window.prompt('اسم المادة:', c.title);
                            if (!title) return;
                            onUpdateCourse(c.id, code, title);
                          }}
                        >
                          تعديل
                        </button>
                        <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => { if (window.confirm(`تأكيد حذف مادة "${c.title}" وكل ملفاتها؟`)) onDeleteCourse(c.id); }}>
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                  {courses.filter((c) => c.level_id === l.id).length === 0 && (
                    <div className="text-[0.8rem]" style={{ color: 'var(--muted)' }}>لا توجد مقررات في هذا المستوى.</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'categories' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <input className="field-input min-w-[200px] flex-1" placeholder="اسم خانة جديدة..." value={newCatLabel} onChange={(e) => setNewCatLabel(e.target.value)} />
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { if (newCatLabel.trim()) { onAddCategory(newCatLabel.trim()); setNewCatLabel(''); } }}>
                + إضافة خانة
              </button>
            </div>
            {categories.map((c) => (
              <div key={c.id} className="list-row-card">
                <input
                  className="field-input max-w-[220px]"
                  value={c.label}
                  onChange={(e) => onUpdateCategory(c.id, e.target.value, c.hidden)}
                />
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-[0.8rem] font-extrabold">
                    <input type="checkbox" checked={!c.hidden} onChange={(e) => onUpdateCategory(c.id, c.label, !e.target.checked)} />
                    ظاهرة
                  </label>
                  <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => onDeleteCategory(c.id)}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'fields' && (
          <div className="flex flex-col gap-3">
            <div className="hint-box">تحكمي بمسميات الحقول وإظهارها/إخفائها في بطاقات الملفات ونماذج الإضافة، ويُحفظ في إعدادات المنصة فوراً.</div>
            {(['term', 'contributor', 'url', 'content'] as const).map((key) => (
              <div key={key} className="list-row-card">
                <label className="field-label m-0 flex-1">{fieldsForm[key].label}</label>
                <input
                  className="field-input max-w-[200px]"
                  value={fieldsForm[key].label}
                  onChange={(e) => setFieldsForm({ ...fieldsForm, [key]: { ...fieldsForm[key], label: e.target.value } })}
                />
                <label className="flex items-center gap-1.5 text-[0.8rem] font-extrabold">
                  <input
                    type="checkbox"
                    checked={fieldsForm[key].visible}
                    onChange={(e) => setFieldsForm({ ...fieldsForm, [key]: { ...fieldsForm[key], visible: e.target.checked } })}
                  />
                  إظهار
                </label>
              </div>
            ))}
            <div className="flex justify-end">
              <button type="button" className="btn btn-primary" onClick={() => onSaveFields(fieldsForm)}>حفظ إعدادات الحقول</button>
            </div>
          </div>
        )}

        {tab === 'appearance' && (
          <div className="flex flex-col gap-4">
            <div>
              <div className="field-label mb-2">قوالب ألوان جاهزة:</div>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'زمردي سطام الذهبي', a: { primary: '#0f4c4c', accent: '#c59b27', bg: '#f6f5f0', card: '#ffffff' } },
                  { name: 'أزرق ملكي', a: { primary: '#1e3a8a', accent: '#eab308', bg: '#f8fafc', card: '#ffffff' } },
                  { name: 'أخضر طبيعي', a: { primary: '#065f46', accent: '#d97706', bg: '#f0fdf4', card: '#ffffff' } },
                  { name: 'رمادي أكاديمي', a: { primary: '#334155', accent: '#b45309', bg: '#f8fafc', card: '#ffffff' } },
                ].map((p) => (
                  <button key={p.name} type="button" className="btn btn-soft btn-sm" onClick={() => setAppearanceForm({ ...appearanceForm, ...p.a })}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label">اللون الأساسي</label>
                <input type="color" className="field-input h-11 p-1" value={appearanceForm.primary} onChange={(e) => setAppearanceForm({ ...appearanceForm, primary: e.target.value })} />
              </div>
              <div>
                <label className="field-label">اللون الثانوي / الذهبي</label>
                <input type="color" className="field-input h-11 p-1" value={appearanceForm.accent} onChange={(e) => setAppearanceForm({ ...appearanceForm, accent: e.target.value })} />
              </div>
              <div>
                <label className="field-label">لون خلفية الصفحة</label>
                <input type="color" className="field-input h-11 p-1" value={appearanceForm.bg} onChange={(e) => setAppearanceForm({ ...appearanceForm, bg: e.target.value })} />
              </div>
              <div>
                <label className="field-label">لون البطاقات</label>
                <input type="color" className="field-input h-11 p-1" value={appearanceForm.card} onChange={(e) => setAppearanceForm({ ...appearanceForm, card: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" className="btn btn-primary" onClick={() => onSaveAppearance(appearanceForm)}>تطبيق وحفظ المظهر</button>
            </div>
          </div>
        )}

        {tab === 'branding' && (
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label">اسم الجامعة</label>
                <input className="field-input" value={brandingForm.universityName} onChange={(e) => setBrandingForm({ ...brandingForm, universityName: e.target.value })} />
              </div>
              <div>
                <label className="field-label">اسم المنصة / القسم</label>
                <input className="field-input" value={brandingForm.platformName} onChange={(e) => setBrandingForm({ ...brandingForm, platformName: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="field-label">الوصف المختصر</label>
              <input className="field-input" value={brandingForm.subtitle} onChange={(e) => setBrandingForm({ ...brandingForm, subtitle: e.target.value })} />
            </div>
            <div>
              <label className="field-label">نص التذييل السفلي</label>
              <input className="field-input" value={brandingForm.footerText} onChange={(e) => setBrandingForm({ ...brandingForm, footerText: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-[0.86rem] font-extrabold">
              <input type="checkbox" checked={brandingForm.bannerEnabled} onChange={(e) => setBrandingForm({ ...brandingForm, bannerEnabled: e.target.checked })} />
              <span>إظهار شريط التنويه العلوي</span>
            </label>
            <div>
              <label className="field-label">نص التنويه العلوي</label>
              <input className="field-input" value={brandingForm.bannerText} onChange={(e) => setBrandingForm({ ...brandingForm, bannerText: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-[0.86rem] font-extrabold">
              <input type="checkbox" checked={brandingForm.peakEnabled} onChange={(e) => setBrandingForm({ ...brandingForm, peakEnabled: e.target.checked })} />
              <span>إظهار تنبيه أوقات الذروة والاختبارات</span>
            </label>
            <div>
              <label className="field-label">نص تنبيه الاختبارات</label>
              <input className="field-input" value={brandingForm.peakText} onChange={(e) => setBrandingForm({ ...brandingForm, peakText: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <button type="button" className="btn btn-primary" onClick={() => onSaveBranding(brandingForm)}>حفظ الهوية والنصوص</button>
            </div>
          </div>
        )}

        {tab === 'categories' && null}
      </ModalBody>

      {editingResource && (
        <ResourceFormModal
          open={!!editingResource}
          onClose={() => setEditingResource(null)}
          courses={courses}
          categories={categories}
          initial={editingResource}
          onSaved={(updated) => { onEditResource(updated as unknown as Resource); setEditingResource(null); }}
        />
      )}
    </Modal>
  );
}
