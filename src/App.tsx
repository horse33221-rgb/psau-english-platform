import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft, Download, FileText, GraduationCap, Inbox, Link2, Lock, LogOut,
  Moon, Pin, Search, Send, Settings, Sun, Trash2, Unlock, X,
} from 'lucide-react';
import { fetchAllData, publicFileUrl, saveSettingsValue, supabase } from '@/lib/db';
import { applyAppearance } from '@/lib/theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import type {
  AccessConfig, Appearance, Branding, Category, Course, FieldsConfig,
  Level, Resource, SettingsValue, StudentRequest,
} from '@/lib/types';
import { AuthModal } from '@/components/AuthModal';
import { PinModal } from '@/components/PinModal';
import { RequestModal } from '@/components/RequestModal';
import { StudioModal, type StudioTab } from '@/components/StudioModal';
import { PreviewModal } from '@/components/PreviewModal';
import { ResourceFormModal } from '@/components/ResourceFormModal';

const safeStr = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const safeLower = (v: unknown) => safeStr(v).toLowerCase();

function Platform() {
  const { session, isAdmin, signOut } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [requests, setRequests] = useState<StudentRequest[]>([]);
  const [branding, setBranding] = useState<Branding | null>(null);
  const [appearance, setAppearance] = useState<Appearance | null>(null);
  const [access, setAccess] = useState<AccessConfig | null>(null);
  const [fields, setFields] = useState<FieldsConfig | null>(null);
  const [adminPin, setAdminPin] = useState('1234');

  const [darkMode, setDarkMode] = useState(false);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [currentLevelId, setCurrentLevelId] = useState<string | null>(null);
  const [currentCourseId, setCurrentCourseId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ text: string; icon: string } | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>('requests');
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const [resourceFormOpen, setResourceFormOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);

  const [feeModalResource, setFeeModalResource] = useState<Resource | null>(null);
  const [senderName, setSenderName] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [submittingFee, setSubmittingFee] = useState(false);

  const showToast = useCallback((text: string, icon = '✅') => {
    setToast({ text, icon });
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const load = useCallback(async () => {
    try {
      const d = await fetchAllData();
      setLevels(Array.isArray(d?.levels) ? d.levels : []);
      setCategories(Array.isArray(d?.categories) ? d.categories : []);
      setCourses(Array.isArray(d?.courses) ? d.courses : []);
      setResources(Array.isArray(d?.resources) ? d.resources : []);
      setRequests(Array.isArray(d?.requests) ? d.requests : []);
      setBranding(d?.branding ?? null);
      setAppearance(d?.appearance ?? null);
      setAccess(d?.access ?? null);
      setFields(d?.fields ?? null);
      setAdminPin(safeStr(d?.adminPin) || '1234');
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذر تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (appearance) applyAppearance(appearance); }, [appearance]);
  useEffect(() => { document.body.classList.toggle('dark-mode', darkMode); }, [darkMode]);

  const supervisor = isAdmin || pinUnlocked;
  const pendingCount = requests.filter((r) => r?.status === 'pending').length;
  const currentLevel = levels.find((l) => l?.id === currentLevelId) ?? null;
  const currentCourse = courses.find((c) => c?.id === currentCourseId) ?? null;
  const visibleCategories = useMemo(
    () => categories.filter((c) => Boolean(c) && !c.hidden),
    [categories],
  );

  const levelCourses = useMemo(
    () => (currentLevelId ? courses.filter((c) => Boolean(c) && c.level_id === currentLevelId) : []),
    [courses, currentLevelId],
  );

  const courseResources = useMemo(() => {
    if (!currentCourseId) return [];
    const list = resources.filter((r) => Boolean(r) && r.course_id === currentCourseId);
    const sorted = [...list].sort((a, b) => Number(Boolean(b?.pinned)) - Number(Boolean(a?.pinned)));
    if (activeTab === 'all') return sorted;
    return sorted.filter((r) => r.category_id === activeTab);
  }, [resources, currentCourseId, activeTab]);

  const searchResults = useMemo(() => {
    const q = safeLower(searchQuery).trim();
    if (!q) return null;
    return {
      matchedCourses: courses.filter((c) => {
        if (!c) return false;
        const anyCourse = c as unknown as Record<string, unknown>;
        const titleOrName = safeStr(anyCourse.title) || safeStr(anyCourse.name);
        return (
          safeLower(anyCourse.code).includes(q) ||
          safeLower(titleOrName).includes(q) ||
          safeLower(anyCourse.notes).includes(q)
        );
      }),
      matchedResources: resources.filter((r) => {
        if (!r) return false;
        const anyRes = r as unknown as Record<string, unknown>;
        return (
          safeLower(anyRes.title).includes(q) ||
          safeLower(anyRes.content).includes(q) ||
          safeLower(anyRes.file_name).includes(q) ||
          safeLower(anyRes.contributor).includes(q)
        );
      }),
    };
  }, [searchQuery, courses, resources]);

  const saveSettings = useCallback(
    async (value: SettingsValue, msg: string) => {
      try {
        await saveSettingsValue(value);
        showToast(msg);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'تعذر الحفظ', '⚠️');
      }
    },
    [showToast],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'var(--bg)', color: 'var(--muted)' }}>
        جارٍ التحميل...
      </div>
    );
  }

  if (loadError || !branding || !appearance || !access || !fields) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
        <div className="text-3xl">⚠️</div>
        <strong>تعذر الاتصال بقاعدة البيانات</strong>
        <p className="text-[0.85rem]" style={{ color: 'var(--muted)' }}>{loadError}</p>
        <button type="button" className="btn btn-primary" onClick={() => { setLoading(true); load(); }}>إعادة المحاولة</button>
      </div>
    );
  }

  const requiresAuth = Boolean(access.authEnabled) && !session && !supervisor;
  const canOpenFiles = Boolean(access.openDownloads) || supervisor || (access.authEnabled ? Boolean(session) : true);
  const feeRequired = Boolean(access.feesEnabled) && !supervisor;

  const openResourceAction = (r: Resource, directUrl?: string) => {
    if (!canOpenFiles) {
      showToast('فتح وتحميل الملفات متوقف حالياً بقرار من المشرفة', '🔒');
      return;
    }
    if (feeRequired) {
      setFeeModalResource(r);
      return;
    }
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setPreviewResource(r);
  };

  const handleSendTransferProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeModalResource) return;
    if (!senderName.trim() || !transferRef.trim()) {
      showToast('اكتبي اسم المحوّلة ورقم المرجع أو الإيصال', '⚠️');
      return;
    }
    setSubmittingFee(true);
    try {
      const payload = {
        action: 'add_resource',
        level_id: currentLevelId || '',
        course_id: feeModalResource.course_id || '',
        target_resource_id: feeModalResource.id,
        category_id: feeModalResource.category_id || '',
        title: `إثبات تحويل رسوم: ${safeStr(feeModalResource.title)}`,
        term: safeStr(access.feeAmount) || 'رسوم',
        source_type: 'payment',
        url: '',
        content: `المبلغ: ${safeStr(access.feeAmount)} | رقم المرجع/الإيصال: ${transferRef.trim()}`,
        sender: senderName.trim(),
        new_course_code: '',
        new_course_title: '',
        status: 'pending',
        file_path: '',
        file_name: '',
        file_size: 0,
        file_type: '',
      };
      const { error } = await supabase.from('requests').insert(payload);
      if (error) throw error;
      await load();
      setSenderName('');
      setTransferRef('');
      setFeeModalResource(null);
      showToast('تم إرسال بيانات التحويل للمشرفة للمراجعة');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر إرسال التحويل', '⚠️');
    } finally {
      setSubmittingFee(false);
    }
  };

  const handleSaveBranding = (b: Branding) => { setBranding(b); saveSettings({ branding: b, appearance, access, fields, adminPin }, 'تم حفظ الهوية والنصوص'); };
  const handleSaveAppearance = (a: Appearance) => { setAppearance(a); saveSettings({ branding, appearance: a, access, fields, adminPin }, 'تم تطبيق وحفظ المظهر'); };
  const handleSaveAccess = (a: AccessConfig) => { setAccess(a); saveSettings({ branding, appearance, access: a, fields, adminPin }, 'تم حفظ مفاتيح التشغيل'); };
  const handleSaveFields = (f: FieldsConfig) => { setFields(f); saveSettings({ branding, appearance, access, fields: f, adminPin }, 'تم حفظ إعدادات الحقول'); };

  const handleApproveRequest = async (r: StudentRequest, targetCourseId: string, targetCategory: string) => {
    let finalFilePath = safeStr(r.file_path);
    const resolvedCategory = safeStr(targetCategory).trim() || 'collections';

    if (finalFilePath) {
      try {
        const downloadPromise = supabase.storage.from('pending-uploads').download(finalFilePath);
        const timeoutPromise = new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error('timeout')), 8000),
        );
        const { data: blob, error: dlErr } = await Promise.race([downloadPromise, timeoutPromise]);
        if (!dlErr && blob) {
          const fname = safeStr(r.file_name);
          const ext = fname.includes('.') ? fname.split('.').pop() : 'bin';
          const destPath = `approved/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from('course-files')
            .upload(destPath, blob, { cacheControl: '3600', upsert: false });
          if (!upErr) {
            finalFilePath = destPath;
          }
        }
      } catch {
        // نحتفظ بالمسار الحالي ولا نوقف نشر التجميعة في المقرر
      }
    }

    const resourcePayload: Record<string, unknown> = {
      course_id: targetCourseId,
      title: safeStr(r.title) || 'تجميعة',
      category_id: resolvedCategory,
      category: resolvedCategory,
      term: safeStr(r.term),
      source_type: safeStr(r.source_type) || 'collection',
      url: safeStr(r.url),
      content: safeStr(r.content),
      contributor: safeStr(r.sender),
      file_path: finalFilePath,
      file_name: safeStr(r.file_name),
      file_size: Number(r.file_size) || 0,
      file_type: safeStr(r.file_type),
      pinned: false,
    };

    const { data: inserted, error } = await supabase
      .from('resources')
      .insert(resourcePayload)
      .select()
      .single();

    if (error) {
      showToast(error.message, '⚠️');
      throw new Error(error.message);
    }

    const { error: updErr } = await supabase
      .from('requests')
      .update({ status: 'approved' })
      .eq('id', r.id);

    if (updErr) {
      showToast(updErr.message, '⚠️');
      throw new Error(updErr.message);
    }

    setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'approved' } : x)));
    if (inserted) setResources((prev) => [inserted as Resource, ...prev]);
    showToast('تم اعتماد الطلب ونشره في المقرر');
  };

  const handleRejectRequest = async (id: string) => {
    const { error } = await supabase.from('requests').update({ status: 'rejected' }).eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)));
    showToast('تم رفض الطلب');
  };

  const handleDeleteRequest = async (id: string) => {
    const { error } = await supabase.from('requests').delete().eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setRequests((prev) => prev.filter((r) => r.id !== id));
    showToast('تم حذف الطلب');
  };

  const handleAddLevel = async (name: string, type: 'mandatory' | 'elective') => {
    const { data, error } = await supabase
      .from('levels').insert({ id: 'lvl_' + Date.now(), name, type, position: levels.length + 1 }).select().single();
    if (error) return showToast(error.message, '⚠️');
    if (data) { setLevels((p) => [...p, data as Level]); showToast('تمت إضافة المستوى'); }
  };

  const handleDeleteLevel = async (id: string) => {
    const { error } = await supabase.from('levels').delete().eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setLevels((p) => p.filter((l) => l.id !== id));
    if (currentLevelId === id) { setCurrentLevelId(null); setCurrentCourseId(null); }
    showToast('تم حذف المستوى');
  };

  const handleAddCategory = async (label: string) => {
    const { data, error } = await supabase
      .from('categories').insert({ id: 'cat_' + Date.now(), label, position: categories.length + 1 }).select().single();
    if (error) return showToast(error.message, '⚠️');
    if (data) { setCategories((p) => [...p, data as Category]); showToast('تمت إضافة الخانة'); }
  };

  const handleUpdateCategory = async (id: string, label: string, hidden: boolean) => {
    setCategories((p) => p.map((c) => (c.id === id ? { ...c, label, hidden } : c)));
    const { error } = await supabase.from('categories').update({ label, hidden }).eq('id', id);
    if (error) return showToast(error.message, '⚠️');
  };

  const handleDeleteCategory = async (id: string) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setCategories((p) => p.filter((c) => c.id !== id));
    showToast('تم حذف الخانة');
  };

  const handleDeleteCourse = async (id: string) => {
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setCourses((p) => p.filter((c) => c.id !== id));
    if (currentCourseId === id) setCurrentCourseId(null);
    showToast('تم حذف المقرر');
  };

  const handleUpdateCourse = async (id: string, code: string, title: string) => {
    const { error } = await supabase.from('courses').update({ code, title }).eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setCourses((p) => p.map((c) => (c.id === id ? { ...c, code, title } : c)));
    showToast('تم حفظ تعديلات المقرر');
  };

  const handleTogglePinResource = async (r: Resource) => {
    const pinned = !r.pinned;
    const { error } = await supabase.from('resources').update({ pinned }).eq('id', r.id);
    if (error) return showToast(error.message, '⚠️');
    setResources((p) => p.map((x) => (x.id === r.id ? { ...x, pinned } : x)));
    showToast(pinned ? 'تم تثبيت التجميعة' : 'تم إلغاء التثبيت');
  };

  const handleDeleteResource = async (id: string) => {
    const { error } = await supabase.from('resources').delete().eq('id', id);
    if (error) return showToast(error.message, '⚠️');
    setResources((p) => p.filter((r) => r.id !== id));
    showToast('تم حذف التجميعة');
  };

  const handleSubmitRequest = async (payload: Record<string, string | number>) => {
    const { error } = await supabase.from('requests').insert(payload);
    if (error) throw new Error(error.message);
    await load();
    setRequestModalOpen(false);
    showToast('تم إرسال طلبكِ للمشرفة للمراجعة');
  };

  const getCourseTitle = (c: Course) => {
    const anyC = c as unknown as Record<string, unknown>;
    return safeStr(anyC.title) || safeStr(anyC.name) || safeStr(anyC.code);
  };

  return (
    <div className="flex min-h-screen flex-col" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      {branding.bannerEnabled && safeStr(branding.bannerText).trim() && (
        <div className="px-4 py-2 text-center text-[0.84rem] font-extrabold" style={{ backgroundColor: branding.bannerBg, color: branding.bannerColor }}>
          📢 {branding.bannerText}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b-[3px]" style={{ background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%)', borderBottomColor: 'var(--accent)', boxShadow: '0 6px 24px rgba(15,23,42,0.16)' }}>
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-3 px-4 py-3.5 sm:px-6 lg:grid-cols-[auto_minmax(240px,1fr)_auto] lg:items-center lg:gap-4">
          <div className="flex items-center justify-between gap-2.5">
            <button type="button" onClick={() => { setCurrentLevelId(null); setCurrentCourseId(null); }} className="flex items-center gap-3 text-right">
              <div className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-[14px] border border-white/25 bg-white/[0.14] text-2xl">
                {branding.emoji || <GraduationCap size={24} className="text-white" />}
              </div>
              <div>
                <div className="text-[0.78rem] font-extrabold leading-tight text-amber-200">{branding.universityName}</div>
                <div className="text-[1.05rem] font-black leading-snug text-white sm:text-[1.15rem]">{branding.platformName}</div>
                <div className="text-[0.76rem] text-white/80">{branding.subtitle}</div>
              </div>
            </button>
            <div className="flex items-center gap-1.5 lg:hidden">
              <button type="button" onClick={() => setDarkMode(!darkMode)} className="btn btn-ghost-light btn-sm">{darkMode ? <Sun size={16} /> : <Moon size={16} />}</button>
              {supervisor && (
                <button type="button" onClick={() => { setStudioTab('requests'); setStudioOpen(true); }} className="btn btn-ghost-light btn-sm">
                  <Inbox size={16} />{pendingCount > 0 && <span className="badge-count">{pendingCount}</span>}
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحثي برمز المادة (160، 210، 491) أو اسمها أو تجميعة..."
              className="w-full rounded-[14px] border-2 border-transparent py-2.5 pl-10 pr-[42px] text-[0.92rem] font-bold shadow-sm outline-none focus:border-[var(--accent)]"
              style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="absolute left-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setDarkMode(!darkMode)} className="btn btn-ghost-light btn-sm hidden lg:inline-flex">
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}<span>{darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </button>
            {access.authEnabled && !session && (
              <button type="button" onClick={() => { setAuthMode('signin'); setAuthModalOpen(true); }} className="btn btn-ghost-light btn-sm">
                <Lock size={15} /><span>دخول الطالبات</span>
              </button>
            )}
            {access.authEnabled && session && (
              <button type="button" onClick={() => signOut()} className="btn btn-ghost-light btn-sm">
                <LogOut size={15} /><span>خروج</span>
              </button>
            )}
            {supervisor ? (
              <>
                <button type="button" onClick={() => { setStudioTab('requests'); setStudioOpen(true); }} className="btn btn-accent btn-sm hidden lg:inline-flex">
                  <Inbox size={15} /><span>طلبات الطالبات</span>{pendingCount > 0 && <span className="badge-count">{pendingCount}</span>}
                </button>
                <button type="button" onClick={() => { setStudioTab('switches'); setStudioOpen(true); }} className="btn btn-ghost-light btn-sm hidden lg:inline-flex">
                  <Settings size={15} /><span>الإدارة والمظهر</span>
                </button>
                <button type="button" onClick={() => setPinUnlocked(false)} className="btn btn-ghost-light btn-sm hidden lg:inline-flex">
                  <Unlock size={15} /><span>قفل</span>
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setPinModalOpen(true)} className="btn btn-ghost-light btn-sm hidden lg:inline-flex">
                <Lock size={15} /><span>دخول المشرفة</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {supervisor && (
        <div className="border-b border-slate-800 bg-slate-900 px-4 py-2 text-[0.83rem] text-slate-50">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
              <strong className="text-green-300">وضع المشرفة مفعّل:</strong>
              <span className="text-slate-300">
                الرسوم حالياً: <strong>{access.feesEnabled ? `مفعّلة (${safeStr(access.feeAmount) || 'محددة'})` : 'مقفلة (مجاني للكل)'}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setStudioTab('switches'); setStudioOpen(true); }} className="btn btn-accent btn-sm">مفاتيح التشغيل</button>
              <button type="button" onClick={() => setPinUnlocked(false)} className="btn btn-danger-soft btn-sm">قفل</button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-7 sm:px-6">
        {branding.peakEnabled && safeStr(branding.peakText).trim() && !searchResults && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 px-4" style={{ background: 'linear-gradient(90deg, rgba(15,76,76,0.10), rgba(197,155,39,0.16))', borderColor: 'rgba(197,155,39,0.35)' }}>
            <div className="flex items-center gap-2.5 text-[0.86rem] font-extrabold">⏰ {branding.peakText}</div>
            <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-accent btn-sm">
              <Send size={14} /><span>إرسال تجميعة</span>
            </button>
          </div>
        )}

        {requiresAuth && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="text-[0.88rem] font-extrabold">🔐 تسجيل الدخول إلزامي حالياً — سجلي الدخول أو أنشئي حساباً لتصفح المقررات والملفات.</div>
            <button type="button" onClick={() => { setAuthMode('signin'); setAuthModalOpen(true); }} className="btn btn-primary btn-sm">تسجيل الدخول / إنشاء حساب</button>
          </div>
        )}

        {searchResults && (
          <section className="mb-6 rounded-[18px] border p-5" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[1.1rem] font-black">نتائج البحث</h2>
                <p className="text-[0.85rem]" style={{ color: 'var(--muted)' }}>{searchResults.matchedCourses.length} مادة و{searchResults.matchedResources.length} تجميعة مطابقة</p>
              </div>
              <button type="button" onClick={() => setSearchQuery('')} className="btn btn-soft btn-sm">إغلاق البحث</button>
            </div>
            {searchResults.matchedCourses.length === 0 && searchResults.matchedResources.length === 0 && (
              <div className="py-6 text-center text-[0.9rem]" style={{ color: 'var(--muted)' }}>لا توجد نتائج مطابقة لكلمة البحث.</div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {searchResults.matchedCourses.map((c) => (
                <button key={c.id} type="button" onClick={() => { setSearchQuery(''); openLevel(c.level_id); }} className="rounded-2xl border p-3.5 text-right hover:border-[var(--primary)]" style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                  <span className="slot-chip mb-1.5" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>{safeStr(c.code)}</span>
                  <div className="text-[0.95rem] font-extrabold">{getCourseTitle(c)}</div>
                  <div className="text-[0.78rem]" style={{ color: 'var(--muted)' }}>{levels.find((l) => l?.id === c.level_id)?.name ?? ''}</div>
                </button>
              ))}
              {searchResults.matchedResources.map((r) => (
                <button key={r.id} type="button" onClick={() => openResourceAction(r)} className="rounded-2xl border p-3.5 text-right hover:border-[var(--primary)]" style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                  <div className="text-[0.95rem] font-extrabold">{safeStr(r.title) || 'تجميعة'}</div>
                  <div className="text-[0.78rem]" style={{ color: 'var(--muted)' }}>
                    {categories.find((c) => c?.id === r.category_id)?.label ?? ''} • {courses.find((c) => c?.id === r.course_id) ? getCourseTitle(courses.find((c) => c?.id === r.course_id)!) : ''}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {!currentLevel && !searchResults && (
          <section>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-[1.35rem] font-black">المستويات الدراسية والمواد الاختيارية</h2>
                <p className="text-[0.88rem]" style={{ color: 'var(--muted)' }}>اختاري المستوى (من 1 إلى 8) أو المواد الاختيارية لعرض مقرراته</p>
              </div>
              {access.submissionsEnabled && (
                <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-primary">
                  <Send size={15} /><span>إرسال طلب أو مشاركة</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {levels.map((l) => {
                const lvlCourses = courses.filter((c) => c?.level_id === l.id);
                const lvlRes = resources.filter((r) => lvlCourses.some((c) => c.id === r?.course_id));
                const elective = l.type === 'elective';
                return (
                  <button key={l.id} type="button" onClick={() => openLevel(l.id)} className="group relative overflow-hidden rounded-[18px] border p-5 text-right shadow-sm transition-transform hover:-translate-y-[3px]" style={{ background: 'var(--card)', borderColor: elective ? 'var(--accent)' : 'var(--border)' }}>
                    <span className="absolute inset-x-0 top-0 h-[5px]" style={{ backgroundColor: elective ? 'var(--accent)' : 'var(--primary)' }} />
                    <div className="flex items-center justify-between gap-2.5">
                      <span className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-[14px] text-[1.15rem] font-black" style={{ backgroundColor: elective ? 'var(--accent)' : 'var(--primary)', color: elective ? '#0f172a' : '#fff' }}>
                        {elective ? '★' : levels.indexOf(l) + 1}
                      </span>
                      <span className="rounded-full px-2.5 py-1 text-[0.75rem] font-extrabold" style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>{lvlCourses.length} مادة</span>
                    </div>
                    <div className="mt-3 text-[1.16rem] font-black">{safeStr(l.name)}</div>
                    <div className="mt-0.5 text-[0.84rem]" style={{ color: 'var(--muted)' }}>
                      {elective ? 'مقررات اختيارية حسب ميولكِ' : 'صفحة مستقلة بمقررات وتجميعات المستوى'}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t pt-3 text-[0.82rem] font-extrabold" style={{ borderColor: 'var(--border)' }}>
                      <span style={{ color: 'var(--primary)' }}>{lvlRes.length} تجميعة</span>
                      <span className="transition-transform group-hover:-translate-x-1">فتح ←</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {currentLevel && !currentCourse && !searchResults && (
          <section>
            <LevelBanner
              level={currentLevel}
              onBack={() => setCurrentLevelId(null)}
              levels={levels}
              onSelectLevel={(id) => { setCurrentLevelId(id); setCurrentCourseId(null); }}
              onSubmit={() => setRequestModalOpen(true)}
              submissionsEnabled={Boolean(access.submissionsEnabled)}
              supervisor={supervisor}
              onAddCourse={() => {
                const code = window.prompt('رمز المادة (مثال: 210 انجل):');
                if (!code) return;
                const title = window.prompt('اسم المادة:');
                if (!title) return;
                supabase.from('courses').insert({ level_id: currentLevel.id, code, title, position: levelCourses.length + 1 }).select().single()
                  .then(({ data, error }) => {
                    if (error) return showToast(error.message, '⚠️');
                    if (data) { setCourses((p) => [...p, data as Course]); showToast('تمت إضافة المقرر'); }
                  });
              }}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {levelCourses.map((c) => {
                const cRes = resources.filter((r) => r?.course_id === c.id);
                return (
                  <button key={c.id} type="button" onClick={() => { setCurrentCourseId(c.id); setActiveTab('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="group relative overflow-hidden rounded-[18px] border p-5 text-right shadow-sm transition-transform hover:-translate-y-[3px]" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                    <span className="absolute inset-x-0 top-0 h-[5px]" style={{ backgroundColor: 'var(--primary)' }} />
                    <div className="flex items-center justify-between gap-2.5">
                      <span className="rounded-[10px] px-3 py-1 text-[0.8rem] font-black" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>{safeStr(c.code)}</span>
                      <span className="rounded-full px-2.5 py-1 text-[0.75rem] font-extrabold" style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>{cRes.length} ملف</span>
                    </div>
                    <div className="mt-3 text-[1.1rem] font-black">{getCourseTitle(c)}</div>
                    {safeStr(c.notes) && <div className="mt-0.5 text-[0.82rem]" style={{ color: 'var(--muted)' }}>{safeStr(c.notes)}</div>}
                    <div className="mt-4 flex items-center justify-between border-t pt-3 text-[0.82rem] font-extrabold" style={{ borderColor: 'var(--border)' }}>
                      <span style={{ color: 'var(--primary)' }}>{categories.filter((cat) => cat && cRes.some((r) => r.category_id === cat.id)).map((cat) => cat.label).slice(0, 3).join(' • ') || 'لا تجميعات بعد'}</span>
                      <span className="transition-transform group-hover:-translate-x-1">عرض الملفات ←</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {levelCourses.length === 0 && (
              <div className="empty-state">
                <div className="mb-2 text-3xl">📚</div>
                <div className="font-extrabold" style={{ color: 'var(--text)' }}>لا توجد مواد مضافة في هذا المستوى حالياً</div>
                {supervisor && <button type="button" className="btn btn-primary btn-sm mt-3" onClick={() => {
                  const code = window.prompt('رمز المادة:');
                  if (!code) return;
                  const title = window.prompt('اسم المادة:');
                  if (!title) return;
                  supabase.from('courses').insert({ level_id: currentLevel.id, code, title, position: 1 }).select().single()
                    .then(({ data, error }) => {
                      if (error) return showToast(error.message, '⚠️');
                      if (data) { setCourses((p) => [...p, data as Course]); showToast('تمت إضافة المقرر'); }
                    });
                }}>+ إضافة مادة</button>}
              </div>
            )}
          </section>
        )}

        {currentCourse && !searchResults && (
          <section>
            <div className="mb-5 rounded-[18px] border p-5" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border)' }}>
                <button type="button" onClick={() => setCurrentCourseId(null)} className="btn btn-soft btn-sm">
                  <ChevronLeft size={15} className="rotate-180" /><span>العودة لمواد {currentLevel?.name ?? ''}</span>
                </button>
                <div className="flex flex-wrap gap-2">
                  {access.submissionsEnabled && (
                    <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-soft btn-sm"><Send size={14} /><span>مشاركة / طلب</span></button>
                  )}
                  {supervisor && (
                    <button type="button" onClick={() => { setEditingResource(null); setResourceFormOpen(true); }} className="btn btn-primary btn-sm">+ إضافة ملف</button>
                  )}
                </div>
              </div>
              <span className="rounded-[10px] px-3 py-1 text-[0.8rem] font-black" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>{safeStr(currentCourse.code)}</span>
              <h2 className="mt-2 text-[1.5rem] font-black">{getCourseTitle(currentCourse)}</h2>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" className={`pill-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>الكل ({resources.filter((r) => r?.course_id === currentCourse.id).length})</button>
                {visibleCategories.map((c) => {
                  const n = resources.filter((r) => r?.course_id === currentCourse.id && r?.category_id === c.id).length;
                  return (
                    <button key={c.id} type="button" className={`pill-btn ${activeTab === c.id ? 'active' : ''}`} onClick={() => setActiveTab(c.id)}>
                      {c.label} ({n})
                    </button>
                  );
                })}
              </div>
            </div>

            {courseResources.length === 0 ? (
              <div className="empty-state">
                <div className="mb-2 text-3xl">🗂️</div>
                <div className="font-extrabold" style={{ color: 'var(--text)' }}>لا توجد ملفات في هذه الخانة بعد</div>
                <p className="mt-1 text-[0.85rem]">شاركي تجميعة أو ملخصاً لتعم الفائدة على زميلاتكِ.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {courseResources.map((r) => {
                  const cat = categories.find((c) => c?.id === r.category_id);
                  const fileUrl = r.file_path ? publicFileUrl('course-files', r.file_path) : undefined;
                  return (
                    <div key={r.id} className="flex flex-col justify-between gap-3 rounded-[18px] border p-5 shadow-sm" style={{ background: 'var(--card)', borderColor: r.pinned ? 'var(--accent)' : 'var(--border)' }}>
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {cat && <span className="slot-chip">{cat.label}</span>}
                          {r.pinned && <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[0.72rem] font-black" style={{ backgroundColor: 'var(--accent)', color: '#0f172a' }}><Pin size={11} /> مثبّتة</span>}
                        </div>
                        <h3 className="mt-1.5 text-[1.05rem] font-black">{safeStr(r.title)}</h3>
                        {fields.term?.visible && r.term && <div className="mt-1 text-[0.8rem]" style={{ color: 'var(--muted)' }}>{fields.term.label}: {r.term}</div>}
                        {fields.contributor?.visible && r.contributor && <div className="mt-0.5 text-[0.8rem]" style={{ color: 'var(--muted)' }}>{fields.contributor.label}: {r.contributor}</div>}
                        {fields.content?.visible && r.content && <p className="mt-2 line-clamp-3 text-[0.84rem]" style={{ color: 'var(--muted)' }}>{r.content}</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {r.file_path && (
                          <button type="button" onClick={() => openResourceAction(r, fileUrl)} className="btn btn-primary btn-sm flex-1">
                            {safeStr(r.file_name).match(/\.(pdf|doc|docx)$/i) ? <FileText size={14} /> : <Download size={14} />}
                            <span>{feeRequired ? 'فتح الملف (برسوم)' : 'فتح الملف'}</span>
                          </button>
                        )}
                        {r.url && (
                          <button type="button" onClick={() => openResourceAction(r, r.url)} className="btn btn-soft btn-sm flex-1">
                            <Link2 size={14} /><span>{feeRequired ? 'الرابط (برسوم)' : 'الرابط الخارجي'}</span>
                          </button>
                        )}
                        {(r.content || (!r.file_path && !r.url)) && (
                          <button type="button" className="btn btn-soft btn-sm flex-1" onClick={() => openResourceAction(r)}>
                            {feeRequired ? 'قراءة (برسوم)' : 'قراءة'}
                          </button>
                        )}
                        {supervisor && (
                          <>
                            <button type="button" className="btn btn-soft btn-sm" title="تعديل" onClick={() => { setEditingResource(r); setResourceFormOpen(true); }}>تعديل</button>
                            <button type="button" className="btn btn-soft btn-sm" title="تثبيت" onClick={() => handleTogglePinResource(r)}><Pin size={14} /></button>
                            <button type="button" className="btn btn-danger-soft btn-sm" title="حذف" onClick={() => { if (window.confirm('تأكيد حذف هذه التجميعة؟')) handleDeleteResource(r.id); }}><Trash2 size={14} /></button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="border-t px-4 py-5 text-[0.83rem]" style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--muted)' }}>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-extrabold" style={{ color: 'var(--text)' }}>{branding.footerText}</div>
            <div className="mt-0.5 text-[0.77rem]">مبادرة طلابية تنظيمية للملخصات والمصادر المتاحة — يُحترم حق الملكية الفكرية ويُزال أي محتوى بطلب أصحاب الشأن.</div>
          </div>
          <div className="font-extrabold" style={{ color: 'var(--primary)' }}>كلية الآداب والعلوم 🎓</div>
        </div>
      </footer>

      {feeModalResource && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border p-5 shadow-xl" style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-[1.05rem] font-black">رسوم الوصول والتحويل</h3>
              <button type="button" onClick={() => setFeeModalResource(null)} className="btn btn-soft btn-sm"><X size={15} /></button>
            </div>
            <form onSubmit={handleSendTransferProof} className="mt-4 space-y-3 text-[0.86rem]">
              <div className="rounded-xl border p-3" style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                <div className="font-black">الملف: {safeStr(feeModalResource.title)}</div>
                <div className="mt-1 font-extrabold" style={{ color: 'var(--primary)' }}>المبلغ المطلوب: {safeStr(access.feeAmount) || 'محدد من المشرفة'}</div>
                {safeStr(access.bankHolder) && <div className="mt-1">اسم المستفيد: <strong>{safeStr(access.bankHolder)}</strong></div>}
                {safeStr(access.bankAccount) && <div className="mt-0.5">رقم الحساب / الآيبان: <strong dir="ltr">{safeStr(access.bankAccount)}</strong></div>}
                {safeStr(access.feeInstructions) && <p className="mt-1.5 text-[0.8rem]" style={{ color: 'var(--muted)' }}>{safeStr(access.feeInstructions)}</p>}
              </div>
              <div>
                <label className="mb-1 block font-extrabold">اسم المحوّلة</label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="اكتبي اسمكِ الثلاثي"
                  className="w-full rounded-xl border px-3 py-2 text-[0.88rem] outline-none"
                  style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                />
              </div>
              <div>
                <label className="mb-1 block font-extrabold">رقم المرجع / آخر 4 أرقام من التحويل</label>
                <input
                  type="text"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder="مثال: 9842 أو رقم الإيصال"
                  className="w-full rounded-xl border px-3 py-2 text-[0.88rem] outline-none"
                  style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFeeModalResource(null)} className="btn btn-soft btn-sm">إلغاء</button>
                <button type="submit" disabled={submittingFee} className="btn btn-primary btn-sm">
                  {submittingFee ? 'جارٍ الإرسال...' : 'إرسال إثبات التحويل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PinModal open={pinModalOpen} onClose={() => setPinModalOpen(false)} onVerify={(pin) => { if (pin === adminPin) { setPinUnlocked(true); setPinModalOpen(false); showToast('تم تفعيل وضع المشرفة'); return true; } return false; }} />
      <AuthModal open={authModalOpen} mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthModalOpen(false)} />
      <RequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        onSubmit={handleSubmitRequest}
        levels={levels}
        categories={categories}
        courses={courses}
        defaultLevelId={currentLevelId}
        defaultCourseId={currentCourseId}
        submissionsEnabled={Boolean(access.submissionsEnabled)}
      />
      <StudioModal
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
        tab={studioTab}
        onTabChange={setStudioTab}
        requests={requests}
        levels={levels}
        categories={categories}
        courses={courses}
        resources={resources}
        branding={branding}
        appearance={appearance}
        access={access}
        fields={fields}
        adminPin={adminPin}
        onSavePin={(newPin) => {
          setAdminPin(newPin);
          saveSettings({ branding, appearance, access, fields, adminPin: newPin }, 'تم تحديث رمز المشرفة');
        }}
        onApproveRequest={handleApproveRequest}
        onRejectRequest={handleRejectRequest}
        onDeleteRequest={handleDeleteRequest}
        onSaveBranding={handleSaveBranding}
        onSaveAppearance={handleSaveAppearance}
        onSaveAccess={handleSaveAccess}
        onSaveFields={handleSaveFields}
        onAddLevel={handleAddLevel}
        onDeleteLevel={handleDeleteLevel}
        onAddCategory={handleAddCategory}
        onUpdateCategory={handleUpdateCategory}
        onDeleteCategory={handleDeleteCategory}
        onDeleteCourse={handleDeleteCourse}
        onUpdateCourse={handleUpdateCourse}
        onEditResource={(updated) => setResources((p) => p.map((r) => (r.id === updated.id ? updated : r)))}
        onTogglePinResource={handleTogglePinResource}
        onDeleteResource={handleDeleteResource}
      />
      <ResourceFormModal
        open={resourceFormOpen}
        onClose={() => setResourceFormOpen(false)}
        courses={courses}
        categories={categories}
        initial={editingResource}
        defaultCourseId={currentCourseId}
        onSaved={(r) => {
          setResources((p) => (editingResource ? p.map((x) => (x.id === r.id ? r : x)) : [r, ...p]));
          setResourceFormOpen(false);
          showToast('تم الحفظ والنشر');
        }}
      />
      <PreviewModal resource={previewResource} categories={categories} onClose={() => setPreviewResource(null)} />

      {toast && (
        <div className="fixed bottom-5 left-5 z-[80] flex items-center gap-2 rounded-2xl px-5 py-3 text-[0.86rem] font-extrabold text-white shadow-xl" style={{ backgroundColor: '#0f172a' }}>
          <span>{toast.icon}</span><span>{toast.text}</span>
        </div>
      )}
    </div>
  );

  function openLevel(id: string) {
    setCurrentLevelId(id);
    setCurrentCourseId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function LevelBanner({
  level, onBack, levels, onSelectLevel, onSubmit, submissionsEnabled, supervisor, onAddCourse,
}: {
  level: Level;
  onBack: () => void;
  levels: Level[];
  onSelectLevel: (id: string) => void;
  onSubmit: () => void;
  submissionsEnabled: boolean;
  supervisor: boolean;
  onAddCourse: () => void;
}) {
  return (
    <div className="mb-5 rounded-[18px] border p-5" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border)' }}>
        <button type="button" onClick={onBack} className="btn btn-soft btn-sm">
          <ChevronLeft size={15} className="rotate-180" /><span>العودة للمستويات</span>
        </button>
        <div className="flex flex-wrap gap-2">
          {submissionsEnabled && (
            <button type="button" onClick={onSubmit} className="btn btn-soft btn-sm"><Send size={14} /><span>طلب إضافة / حذف</span></button>
          )}
          {supervisor && (
            <button type="button" onClick={onAddCourse} className="btn btn-primary btn-sm">+ إضافة مادة للمستوى</button>
          )}
        </div>
      </div>
      <span className="rounded-[10px] px-3 py-1 text-[0.8rem] font-black" style={{ backgroundColor: 'var(--primary)', color: '#fff' }}>{safeStr(level.name)}</span>
      <h2 className="mt-2 text-[1.5rem] font-black">مقررات {safeStr(level.name)}</h2>
      {level.type === 'elective' && (
        <div className="mt-4 rounded-2xl border p-4 text-[0.85rem]" style={{ background: 'var(--accent-soft)', borderColor: 'rgba(197,155,39,0.35)', color: 'var(--accent-text)' }}>
          <div className="text-[0.9rem] font-black">💡 نصائح مختصرة لاختيار المقررات الاختيارية:</div>
          <ul className="mt-1.5 list-disc pr-5 font-bold">
            <li>اختاري المادة التي تتماشى مع ميولكِ (اللغويات، الترجمة، الأدب، أو الدراسات الثقافية).</li>
            <li>استشيري طالبات المستويات الأعلى حول طبيعة التقييم والمشاريع في كل مقرر اختياري.</li>
            <li>تأكدي من توفر متطلب المادة إن وُجد ومن توزيع الساعات في جدولكِ الفصلي.</li>
          </ul>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-1.5 overflow-x-auto border-t pt-3" style={{ borderColor: 'var(--border)' }}>
        {levels.map((l) => (
          <button key={l.id} type="button" onClick={() => onSelectLevel(l.id)} className={`pill-btn ${l.id === level.id ? 'active' : ''}`}>{safeStr(l.name)}</button>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Platform />
    </AuthProvider>
  );
}
