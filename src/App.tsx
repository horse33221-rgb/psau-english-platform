import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Inbox,
  KeyRound,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Pin,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase } from './lib/supabase';

const DEFAULT_LEVELS = [
  { id: 'level-1', name: 'المستوى الأول', sort_order: 1, is_elective: false },
  { id: 'level-2', name: 'المستوى الثاني', sort_order: 2, is_elective: false },
  { id: 'level-3', name: 'المستوى الثالث', sort_order: 3, is_elective: false },
  { id: 'level-4', name: 'المستوى الرابع', sort_order: 4, is_elective: false },
  { id: 'level-5', name: 'المستوى الخامس', sort_order: 5, is_elective: false },
  { id: 'level-6', name: 'المستوى السادس', sort_order: 6, is_elective: false },
  { id: 'level-7', name: 'المستوى السابع', sort_order: 7, is_elective: false },
  { id: 'level-8', name: 'المستوى الثامن', sort_order: 8, is_elective: false },
  { id: 'electives', name: 'المواد الاختيارية', sort_order: 9, is_elective: true },
];

const DEFAULT_CONFIG = {
  platform_name: 'منصة تجميعات قسم اللغة الإنجليزية — جامعة الأمير سطام',
  paid_mode: false,
  subscription_fee: '29',
  payment_instructions: 'للتفعيل والاشتراك يرجى إتمام الدفع ثم التواصل مع المشرفة لتفعيل حسابكِ.',
  payment_link: '',
  require_student_login: false,
  allow_public_download: true,
  allow_requests: true,
};

const CATEGORIES = ['الكل', 'فاينل', 'مد', 'تجميعات', 'ملخصات', 'شروحات', 'نماذج اختبارات'];

function isValidUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function App() {
  const [levels, setLevels] = useState(DEFAULT_LEVELS);
  const [courses, setCourses] = useState([]);
  const [resources, setResources] = useState([]);
  const [requests, setRequests] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // التنقل: null = المستويات، levelId = مواد المستوى، courseId = ملفات المادة
  const [selectedLevelId, setSelectedLevelId] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [activeCategory, setActiveCategory] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // المصادقة
  const [session, setSession] = useState(null);
  const [isAdminMode, setIsAdminMode] = useState(false);

  // نافذة دخول/إنشاء حساب طالبة
  const [studentAuthOpen, setStudentAuthOpen] = useState(false);
  const [studentIsSignUp, setStudentIsSignUp] = useState(false);
  const [studentForm, setStudentForm] = useState({ email: '', password: '' });
  const [studentAuthLoading, setStudentAuthLoading] = useState(false);

  // نافذة إرسال طلب/ملف من طالبة
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestFile, setRequestFile] = useState(null);
  const [requestUploading, setRequestUploading] = useState(false);
  const [requestForm, setRequestForm] = useState({
    request_type: 'إضافة ملف أو تجميعة',
    level_name: 'المستوى الأول',
    course_code: '',
    category: 'تجميعات',
    title: '',
    details: '',
  });

  // نافذة المشرفة
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [adminTab, setAdminTab] = useState('controls');

  // نماذج إضافة المشرفة
  const [newCourse, setNewCourse] = useState({
    level_id: 'level-1',
    code: '',
    name: '',
    notes: '',
  });
  const [resourceFile, setResourceFile] = useState(null);
  const [resourceUploading, setResourceUploading] = useState(false);
  const [newResource, setNewResource] = useState({
    course_id: '',
    category: 'فاينل',
    title: '',
    url_or_text: '',
    semester: '',
    contributor: '',
    is_pinned: false,
  });

  const showNotice = (type, message) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const current = data.session || null;
      setSession(current);
      if (current && current.user?.user_metadata?.role !== 'student') {
        setIsAdminMode(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      if (!nextSession) {
        setIsAdminMode(false);
      } else if (nextSession.user?.user_metadata?.role !== 'student') {
        setIsAdminMode(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadAllData() {
    setLoading(true);
    try {
      const [
        { data: levelsData },
        { data: coursesData },
        { data: resourcesData },
        { data: settingsData },
      ] = await Promise.all([
        supabase.from('levels').select('*').order('sort_order', { ascending: true }),
        supabase.from('courses').select('*').order('code', { ascending: true }),
        supabase
          .from('resources')
          .select('*')
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('settings').select('config').eq('id', 1).maybeSingle(),
      ]);

      if (levelsData && levelsData.length > 0) setLevels(levelsData);
      setCourses(coursesData || []);
      setResources(resourcesData || []);
      if (settingsData?.config) {
        setConfig((prev) => ({ ...prev, ...settingsData.config }));
      }
    } catch (err) {
      showNotice('error', err.message || 'حدث خطأ أثناء تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }

  async function loadAdminRequests() {
    if (!isAdminMode) return;
    const { data } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setRequests(data);
  }

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (isAdminMode) loadAdminRequests();
  }, [isAdminMode]);

  const activeLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) || null,
    [levels, selectedLevelId]
  );

  const levelCourses = useMemo(
    () => courses.filter((c) => c.level_id === selectedLevelId),
    [courses, selectedLevelId]
  );

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const courseResources = useMemo(() => {
    return resources.filter((item) => {
      if (selectedCourseId && item.course_id !== selectedCourseId) return false;
      if (activeCategory !== 'الكل' && item.category !== activeCategory) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.url_or_text.toLowerCase().includes(q) ||
        (item.contributor || '').toLowerCase().includes(q)
      );
    });
  }, [resources, selectedCourseId, activeCategory, searchQuery]);

  // حفظ الإعدادات (الرسوم، التسجيل، التحميل) في Supabase
  async function handleSaveSettings(e) {
    if (e) e.preventDefault();
    const { error } = await supabase
      .from('settings')
      .upsert({ id: 1, config }, { onConflict: 'id' });
    if (error) {
      showNotice('error', error.message);
      return;
    }
    showNotice('success', 'تم حفظ الإعدادات وتطبيقها فوراً على المنصة');
  }

  // تغيير كلمة مرور المشرفة مباشرة في Supabase Auth
  async function handleChangeAdminPassword(e) {
    e.preventDefault();
    if (newAdminPassword.length < 6) {
      showNotice('error', 'كلمة المرور الجديدة يجب أن تكون 6 خانات على الأقل');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
    if (error) {
      showNotice('error', error.message);
      return;
    }
    setNewAdminPassword('');
    showNotice('success', 'تم تغيير كلمة مرور المشرفة بنجاح');
  }

  async function handleSeedLevels() {
    const { error } = await supabase
      .from('levels')
      .upsert(DEFAULT_LEVELS, { onConflict: 'id' });
    if (error) {
      showNotice('error', error.message);
      return;
    }
    showNotice('success', 'تم اعتماد المستويات 1-8 والمواد الاختيارية');
    loadAllData();
  }

  async function handleAddCourse(e) {
    e.preventDefault();
    const id = `${newCourse.level_id}-${newCourse.code.trim().toLowerCase()}-${Date.now()}`;
    const { error } = await supabase.from('courses').insert({
      id,
      level_id: newCourse.level_id,
      code: newCourse.code.trim().toUpperCase(),
      name: newCourse.name.trim(),
      notes: newCourse.notes.trim(),
    });
    if (error) {
      showNotice('error', error.message);
      return;
    }
    setNewCourse({ ...newCourse, code: '', name: '', notes: '' });
    showNotice('success', 'تمت إضافة المقرر');
    loadAllData();
  }

  async function handleDeleteCourse(courseId) {
    const { error } = await supabase.from('courses').delete().eq('id', courseId);
    if (error) {
      showNotice('error', error.message);
      return;
    }
    if (selectedCourseId === courseId) setSelectedCourseId(null);
    showNotice('success', 'تم حذف المقرر');
    loadAllData();
  }

  // إضافة ملف أو تجميعة من المشرفة (مع رفع PDF/Word إلى Storage)
  async function handleAddResource(e) {
    e.preventDefault();
    const targetCourseId = newResource.course_id || selectedCourseId;
    if (!targetCourseId) {
      showNotice('error', 'اختاري المقرر أولاً');
      return;
    }

    setResourceUploading(true);
    let finalUrlOrText = newResource.url_or_text.trim();

    if (resourceFile) {
      const ext = resourceFile.name.split('.').pop();
      const filePath = `${targetCourseId}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('course-files')
        .upload(filePath, resourceFile);
      if (uploadErr) {
        setResourceUploading(false);
        showNotice('error', 'فشل رفع الملف: ' + uploadErr.message);
        return;
      }
      const { data: pubData } = supabase.storage
        .from('course-files')
        .getPublicUrl(filePath);
      finalUrlOrText = pubData.publicUrl;
    }

    if (!finalUrlOrText) {
      setResourceUploading(false);
      showNotice('error', 'أرفقي ملفاً أو اكتبي رابطاً أو ملخصاً');
      return;
    }

    const { error } = await supabase.from('resources').insert({
      course_id: targetCourseId,
      category: newResource.category,
      title: newResource.title.trim(),
      url_or_text: finalUrlOrText,
      semester: newResource.semester.trim(),
      contributor: newResource.contributor.trim(),
      is_pinned: newResource.is_pinned,
    });

    setResourceUploading(false);
    if (error) {
      showNotice('error', error.message);
      return;
    }
    setResourceFile(null);
    setNewResource({
      ...newResource,
      title: '',
      url_or_text: '',
      semester: '',
      contributor: '',
      is_pinned: false,
    });
    showNotice('success', 'تم نشر الملف في المقرر بنجاح');
    loadAllData();
  }

  async function handleDeleteResource(id) {
    const { error } = await supabase.from('resources').delete().eq('id', id);
    if (!error) {
      showNotice('success', 'تم حذف الملف');
      loadAllData();
    }
  }

  async function handleTogglePin(item) {
    await supabase
      .from('resources')
      .update({ is_pinned: !item.is_pinned })
      .eq('id', item.id);
    loadAllData();
  }

  // إرسال مشاركة أو ملف من طالبة للمراجعة
  async function handleSubmitRequest(e) {
    e.preventDefault();
    setRequestUploading(true);
    let storagePath = '';
    let fileName = '';

    if (requestFile) {
      const ext = requestFile.name.split('.').pop();
      storagePath = `pending/${Date.now()}.${ext}`;
      fileName = requestFile.name;
      const { error: upErr } = await supabase.storage
        .from('pending-uploads')
        .upload(storagePath, requestFile);
      if (upErr) {
        setRequestUploading(false);
        showNotice('error', 'فشل رفع الملف: ' + upErr.message);
        return;
      }
    }

    const { error } = await supabase.from('requests').insert({
      request_type: requestForm.request_type,
      level_name: requestForm.level_name,
      course_code: requestForm.course_code.trim().toUpperCase(),
      category: requestForm.category,
      title: requestForm.title.trim(),
      details: requestForm.details.trim(),
      file_name: fileName,
      storage_path: storagePath,
      status: 'pending',
    });

    setRequestUploading(false);
    if (error) {
      showNotice('error', error.message);
      return;
    }
    setRequestModalOpen(false);
    setRequestFile(null);
    setRequestForm({
      request_type: 'إضافة ملف أو تجميعة',
      level_name: 'المستوى الأول',
      course_code: '',
      category: 'تجميعات',
      title: '',
      details: '',
    });
    showNotice('success', 'تم إرسال مشاركتكِ للمشرفة للمراجعة والاعتماد');
  }

  // اعتماد ونشر مشاركة طالبة في المقرر
  async function handleApproveAndPublish(req) {
    const matchedCourse = courses.find(
      (c) => c.code.toUpperCase() === (req.course_code || '').toUpperCase()
    );
    if (!matchedCourse) {
      showNotice('error', `أضيفي المقرر (${req.course_code}) أولاً ثم اضغطي اعتماد ونشر`);
      return;
    }

    let finalUrl = req.details;
    if (req.storage_path) {
      const { data: fileBlob, error: dlErr } = await supabase.storage
        .from('pending-uploads')
        .download(req.storage_path);
      if (!dlErr && fileBlob) {
        const publicPath = `${matchedCourse.id}/${Date.now()}-${req.file_name || 'file'}`;
        const { error: pubUpErr } = await supabase.storage
          .from('course-files')
          .upload(publicPath, fileBlob);
        if (!pubUpErr) {
          const { data: pubUrl } = supabase.storage
            .from('course-files')
            .getPublicUrl(publicPath);
          finalUrl = pubUrl.publicUrl;
        }
      }
    }

    const { error: insErr } = await supabase.from('resources').insert({
      course_id: matchedCourse.id,
      category: req.category || 'تجميعات',
      title: req.title,
      url_or_text: finalUrl,
      contributor: 'مشاركة طالبة',
      is_pinned: false,
    });

    if (insErr) {
      showNotice('error', insErr.message);
      return;
    }

    await supabase.from('requests').update({ status: 'approved' }).eq('id', req.id);
    showNotice('success', 'تم اعتماد الملف ونشره في المقرر بنجاح');
    loadAdminRequests();
    loadAllData();
  }

  async function handleRejectRequest(id) {
    await supabase.from('requests').update({ status: 'rejected' }).eq('id', id);
    loadAdminRequests();
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    setAuthLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: authForm.email.trim(),
      password: authForm.password,
    });
    setAuthLoading(false);
    if (error) {
      showNotice('error', 'بيانات دخول المشرفة غير صحيحة');
      return;
    }
    if (data.user?.user_metadata?.role === 'student') {
      await supabase.auth.signOut();
      showNotice('error', 'هذا الحساب مخصص للطالبات');
      return;
    }
    setIsAdminMode(true);
    setAuthForm({ email: '', password: '' });
    showNotice('success', 'تم تسجيل الدخول كمشرفة');
  }

  async function handleStudentAuth(e) {
    e.preventDefault();
    setStudentAuthLoading(true);
    if (studentIsSignUp) {
      const { error } = await supabase.auth.signUp({
        email: studentForm.email.trim(),
        password: studentForm.password,
        options: { data: { role: 'student' } },
      });
      setStudentAuthLoading(false);
      if (error) {
        showNotice('error', error.message);
        return;
      }
      setStudentAuthOpen(false);
      showNotice('success', 'تم إنشاء الحساب بنجاح');
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: studentForm.email.trim(),
        password: studentForm.password,
      });
      setStudentAuthLoading(false);
      if (error) {
        showNotice('error', 'تأكدي من البريد وكلمة المرور');
        return;
      }
      setStudentAuthOpen(false);
      showNotice('success', 'تم تسجيل الدخول');
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsAdminMode(false);
    showNotice('success', 'تم تسجيل الخروج');
  }

  const isLockedForGuest = config.require_student_login && !session;
  const canDownload = config.allow_public_download || isAdminMode;

  return (
    <div dir="rtl" className="min-h-screen bg-stone-50 text-stone-900">
      {notice && (
        <div
          className={`fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-lg ${
            notice.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-800 text-white'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice.message}</span>
        </div>
      )}

      {/* الهيدر */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <button
            onClick={() => {
              setSelectedLevelId(null);
              setSelectedCourseId(null);
            }}
            className="flex items-center gap-3 text-right"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-900 text-amber-200">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-stone-900 sm:text-lg">
                {config.platform_name}
              </h1>
              <p className="text-xs text-stone-500">
                اضغطي على المستوى ← ثم المادة ← ثم الملفات (فاينل، مد، ملخصات)
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {config.allow_requests && (
              <button
                onClick={() => setRequestModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 ring-1 ring-emerald-800/20 hover:bg-emerald-100 sm:text-sm"
              >
                <Send className="h-4 w-4" />
                <span>إرسال طلب / رفع ملف</span>
              </button>
            )}

            {session && !isAdminMode ? (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3.5 py-2 text-xs font-bold text-stone-800"
              >
                <LogOut className="h-4 w-4" />
                <span>خروج الطالبة</span>
              </button>
            ) : (
              config.require_student_login &&
              !isAdminMode && (
                <button
                  onClick={() => setStudentAuthOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-950"
                >
                  <LogIn className="h-4 w-4" />
                  <span>دخول الطالبات</span>
                </button>
              )
            )}

            <button
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 sm:text-sm"
            >
              <Lock className="h-4 w-4 text-amber-300" />
              <span>{isAdminMode ? 'لوحة المشرفة' : 'دخول المشرفة'}</span>
            </button>
          </div>
        </div>

        {/* شريط الرسوم والاشتراك */}
        {config.paid_mode && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-2.5">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <CreditCard className="h-4 w-4 text-amber-700" />
                <span>
                  الاشتراك مفعّل ({config.subscription_fee} ريال) —{' '}
                  <span className="font-medium">{config.payment_instructions}</span>
                </span>
              </div>
              {config.payment_link && (
                <a
                  href={config.payment_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-extrabold text-stone-950"
                >
                  الدفع والتفعيل
                </a>
              )}
            </div>
          </div>
        )}
      </header>

      {/* قفل المحتوى عند تفعيل إلزام تسجيل دخول الطالبات */}
      {isLockedForGuest ? (
        <main className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
            <Lock className="mx-auto h-10 w-10 text-emerald-900" />
            <h2 className="mt-4 text-lg font-extrabold">تسجيل الدخول مطلوب</h2>
            <p className="mt-2 text-xs text-stone-500 sm:text-sm">
              سجلي الدخول بحسابكِ أو أنشئي حساباً جديداً لتصفح المواد والملفات.
            </p>
            <button
              onClick={() => setStudentAuthOpen(true)}
              className="mt-5 w-full rounded-xl bg-emerald-900 py-3 text-sm font-bold text-white"
            >
              تسجيل الدخول / إنشاء حساب
            </button>
          </div>
        </main>
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-6">
          {/* الخطوة 1: بطاقات المستويات */}
          {!selectedLevelId && (
            <section className="space-y-4">
              <h2 className="text-lg font-extrabold text-stone-900">
                اختاري المستوى الدراسي أو المواد الاختيارية
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {levels.map((lvl) => {
                  const count = courses.filter((c) => c.level_id === lvl.id).length;
                  return (
                    <button
                      key={lvl.id}
                      onClick={() => {
                        setSelectedLevelId(lvl.id);
                        setSelectedCourseId(null);
                      }}
                      className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5 text-right shadow-sm transition hover:border-emerald-700 hover:bg-emerald-50/40"
                    >
                      <div>
                        <p className="text-base font-extrabold text-stone-900">{lvl.name}</p>
                        <p className="mt-1 text-xs text-stone-500">{count} مقرر</p>
                      </div>
                      <Layers className="h-6 w-6 text-emerald-800" />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* الخطوة 2: مواد المستوى المختار */}
          {selectedLevelId && !selectedCourseId && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setSelectedLevelId(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>العودة للمستويات</span>
                </button>
                <h2 className="text-lg font-extrabold text-emerald-950">
                  {activeLevel?.name}
                </h2>
              </div>

              {loading ? (
                <p className="py-10 text-center text-sm text-stone-400">جاري التحميل...</p>
              ) : levelCourses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                  لا توجد مواد مضافة في {activeLevel?.name} حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {levelCourses.map((course) => {
                    const filesCount = resources.filter((r) => r.course_id === course.id).length;
                    return (
                      <div
                        key={course.id}
                        className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-emerald-700"
                      >
                        <button
                          onClick={() => {
                            setSelectedCourseId(course.id);
                            setActiveCategory('الكل');
                          }}
                          className="text-right"
                        >
                          <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950">
                            {course.code}
                          </span>
                          <h3 className="mt-2.5 text-base font-extrabold text-stone-900">
                            {course.name}
                          </h3>
                          {course.notes && (
                            <p className="mt-1 text-xs text-stone-500">{course.notes}</p>
                          )}
                          <p className="mt-3 text-xs font-bold text-emerald-800">
                            عرض الملفات ({filesCount}) ←
                          </p>
                        </button>

                        {isAdminMode && (
                          <button
                            onClick={() => handleDeleteCourse(course.id)}
                            className="mt-3 inline-flex items-center gap-1 self-end text-xs font-bold text-red-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف المادة</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* الخطوة 3: ملفات المادة المختارة (فاينل، مد، تجميعات، الكل) */}
          {selectedLevelId && selectedCourseId && activeCourse && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => setSelectedCourseId(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>العودة لمواد {activeLevel?.name}</span>
                </button>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث داخل المادة..."
                    className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-9 pl-3 text-xs outline-none focus:border-emerald-700 sm:text-sm"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950">
                  {activeCourse.code}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-stone-900">
                  {activeCourse.name}
                </h2>
                {activeCourse.notes && (
                  <p className="mt-1 text-xs text-stone-500">{activeCourse.notes}</p>
                )}

                {/* تبويبات: الكل، فاينل، مد، تجميعات، ملخصات */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        activeCategory === cat
                          ? 'bg-emerald-900 text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* قائمة الملفات */}
                <div className="mt-5 space-y-3">
                  {courseResources.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center text-sm text-stone-500">
                      لا توجد ملفات في هذا التصنيف حالياً.
                    </div>
                  ) : (
                    courseResources.map((res) => {
                      const link = isValidUrl(res.url_or_text);
                      return (
                        <div
                          key={res.id}
                          className={`rounded-2xl border p-4 ${
                            res.is_pinned
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-stone-200 bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                {res.is_pinned && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                                    <Pin className="h-3 w-3" />
                                    مثبت
                                  </span>
                                )}
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                                  {res.category}
                                </span>
                                {res.semester && (
                                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] text-stone-600">
                                    {res.semester}
                                  </span>
                                )}
                              </div>

                              <h3 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                                <FileText className="h-4 w-4 text-emerald-800" />
                                <span>{res.title}</span>
                              </h3>

                              {!canDownload ? (
                                <p className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-500">
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>التحميل مغلق مؤقتاً من قبل المشرفة</span>
                                </p>
                              ) : link ? (
                                <a
                                  href={res.url_or_text}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                                >
                                  <Download className="h-4 w-4" />
                                  <span>فتح / تحميل الملف</span>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <p className="whitespace-pre-line rounded-xl bg-stone-50 p-3 text-sm leading-6 text-stone-700">
                                  {res.url_or_text}
                                </p>
                              )}
                            </div>

                            {isAdminMode && (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => handleTogglePin(res)}
                                  className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-amber-50"
                                >
                                  <Pin className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteResource(res.id)}
                                  className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          )}
        </main>
      )}

      {/* نافذة دخول الطالبات */}
      {studentAuthOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="flex items-center gap-2 font-extrabold">
                <UserPlus className="h-5 w-5 text-emerald-800" />
                <span>{studentIsSignUp ? 'إنشاء حساب طالبة' : 'تسجيل دخول الطالبات'}</span>
              </h3>
              <button onClick={() => setStudentAuthOpen(false)}>
                <X className="h-5 w-5 text-stone-400" />
              </button>
            </div>
            <form onSubmit={handleStudentAuth} className="mt-4 space-y-3">
              <input
                type="email"
                required
                placeholder="البريد الإلكتروني"
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="كلمة المرور"
                value={studentForm.password}
                onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={studentAuthLoading}
                className="w-full rounded-xl bg-emerald-900 py-2.5 text-sm font-bold text-white"
              >
                {studentIsSignUp ? 'إنشاء الحساب' : 'دخول'}
              </button>
              <button
                type="button"
                onClick={() => setStudentIsSignUp(!studentIsSignUp)}
                className="w-full text-center text-xs font-bold text-emerald-800 underline"
              >
                {studentIsSignUp ? 'لديكِ حساب؟ سجلي الدخول' : 'طالبة جديدة؟ أنشئي حساباً'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* نافذة إرسال طلب أو رفع ملف من طالبة */}
      {requestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold">إرسال طلب أو رفع ملف للمراجعة</h3>
              <button onClick={() => setRequestModalOpen(false)}>
                <X className="h-5 w-5 text-stone-400" />
              </button>
            </div>
            <form onSubmit={handleSubmitRequest} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={requestForm.level_name}
                  onChange={(e) => setRequestForm({ ...requestForm, level_name: e.target.value })}
                  className="rounded-xl border border-stone-200 px-3 py-2 text-xs"
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </select>
                <select
                  value={requestForm.category}
                  onChange={(e) => setRequestForm({ ...requestForm, category: e.target.value })}
                  className="rounded-xl border border-stone-200 px-3 py-2 text-xs"
                >
                  <option>فاينل</option>
                  <option>مد</option>
                  <option>تجميعات</option>
                  <option>ملخصات</option>
                  <option>شروحات</option>
                  <option>نماذج اختبارات</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="رمز المقرر (مثال: ENGL 210)"
                value={requestForm.course_code}
                onChange={(e) => setRequestForm({ ...requestForm, course_code: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="عنوان الملف أو الطلب"
                value={requestForm.title}
                onChange={(e) => setRequestForm({ ...requestForm, title: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-700 bg-emerald-50/40 p-3 text-xs font-bold text-emerald-900">
                <Upload className="h-4 w-4" />
                <span>
                  {requestFile ? requestFile.name : 'إرفاق ملف PDF أو Word أو صورة (اختياري)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                  onChange={(e) => setRequestFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <textarea
                rows={2}
                required
                placeholder="رابط خارجي أو تفاصيل إضافية"
                value={requestForm.details}
                onChange={(e) => setRequestForm({ ...requestForm, details: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={requestUploading}
                className="w-full rounded-xl bg-emerald-900 py-2.5 text-sm font-bold text-white"
              >
                {requestUploading ? 'جاري الرفع والإرسال...' : 'إرسال للمشرفة'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* نافذة لوحة المشرفة */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-800" />
                <h3 className="font-extrabold">
                  {isAdminMode ? 'لوحة تحكم المشرفة' : 'دخول المشرفة (Supabase Auth)'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {isAdminMode && (
                  <button
                    onClick={handleLogout}
                    className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-700"
                  >
                    خروج
                  </button>
                )}
                <button onClick={() => setAdminModalOpen(false)}>
                  <X className="h-5 w-5 text-stone-400" />
                </button>
              </div>
            </div>

            {!isAdminMode ? (
              <form onSubmit={handleAdminLogin} className="mt-4 space-y-3">
                <input
                  type="email"
                  required
                  placeholder="البريد الإلكتروني للمشرفة"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder="كلمة المرور"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-emerald-900 py-2.5 text-sm font-bold text-white"
                >
                  {authLoading ? 'جاري التحقق...' : 'دخول المشرفة'}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 p-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setAdminTab('controls')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        adminTab === 'controls' ? 'bg-emerald-900 text-white' : 'bg-white'
                      }`}
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>الرسوم والتشغيل</span>
                    </button>
                    <button
                      onClick={() => setAdminTab('resources')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        adminTab === 'resources' ? 'bg-emerald-900 text-white' : 'bg-white'
                      }`}
                    >
                      المواد والملفات
                    </button>
                    <button
                      onClick={() => setAdminTab('requests')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        adminTab === 'requests' ? 'bg-emerald-900 text-white' : 'bg-white'
                      }`}
                    >
                      <Inbox className="h-3.5 w-3.5" />
                      <span>الطلبات ({requests.length})</span>
                    </button>
                    <button
                      onClick={() => setAdminTab('security')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        adminTab === 'security' ? 'bg-emerald-900 text-white' : 'bg-white'
                      }`}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>تغيير كلمة المرور</span>
                    </button>
                  </div>

                  <button
                    onClick={handleSeedLevels}
                    className="rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-950"
                  >
                    تهيئة المستويات
                  </button>
                </div>

                {/* تبويب مفاتيح الرسوم والتشغيل */}
                {adminTab === 'controls' && (
                  <form onSubmit={handleSaveSettings} className="space-y-3">
                    <label className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
                      <span className="text-xs font-extrabold">تفعيل نظام الرسوم والاشتراك</span>
                      <input
                        type="checkbox"
                        checked={config.paid_mode}
                        onChange={(e) => setConfig({ ...config, paid_mode: e.target.checked })}
                        className="h-5 w-5 accent-emerald-800"
                      />
                    </label>

                    {config.paid_mode && (
                      <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                        <input
                          type="text"
                          placeholder="قيمة الاشتراك بالريال (مثلاً 29)"
                          value={config.subscription_fee}
                          onChange={(e) =>
                            setConfig({ ...config, subscription_fee: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="url"
                          placeholder="رابط الدفع (اختياري)"
                          value={config.payment_link}
                          onChange={(e) =>
                            setConfig({ ...config, payment_link: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="تعليمات الدفع والتفعيل"
                          value={config.payment_instructions}
                          onChange={(e) =>
                            setConfig({ ...config, payment_instructions: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                    )}

                    <label className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
                      <span className="text-xs font-extrabold">إلزام تسجيل دخول الطالبات</span>
                      <input
                        type="checkbox"
                        checked={config.require_student_login}
                        onChange={(e) =>
                          setConfig({ ...config, require_student_login: e.target.checked })
                        }
                        className="h-5 w-5 accent-emerald-800"
                      />
                    </label>

                    <label className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
                      <span className="text-xs font-extrabold">السماح بتحميل الملفات للجميع</span>
                      <input
                        type="checkbox"
                        checked={config.allow_public_download}
                        onChange={(e) =>
                          setConfig({ ...config, allow_public_download: e.target.checked })
                        }
                        className="h-5 w-5 accent-emerald-800"
                      />
                    </label>

                    <label className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
                      <span className="text-xs font-extrabold">استقبال طلبات ومشاركات الطالبات</span>
                      <input
                        type="checkbox"
                        checked={config.allow_requests}
                        onChange={(e) =>
                          setConfig({ ...config, allow_requests: e.target.checked })
                        }
                        className="h-5 w-5 accent-emerald-800"
                      />
                    </label>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-emerald-900 py-2.5 text-xs font-bold text-white"
                    >
                      حفظ وتطبيق الإعدادات فوراً
                    </button>
                  </form>
                )}

                {/* تبويب إضافة مادة ورفع ملف */}
                {adminTab === 'resources' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <form
                      onSubmit={handleAddCourse}
                      className="space-y-2 rounded-2xl border border-stone-200 p-3"
                    >
                      <h4 className="text-xs font-extrabold">إضافة مادة جديدة</h4>
                      <select
                        value={newCourse.level_id}
                        onChange={(e) => setNewCourse({ ...newCourse, level_id: e.target.value })}
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      >
                        {levels.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="رمز المادة (ENGL 101)"
                        value={newCourse.code}
                        onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        required
                        placeholder="اسم المادة"
                        value={newCourse.name}
                        onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-stone-900 py-2 text-xs font-bold text-white"
                      >
                        حفظ المادة
                      </button>
                    </form>

                    <form
                      onSubmit={handleAddResource}
                      className="space-y-2 rounded-2xl border border-stone-200 p-3"
                    >
                      <h4 className="text-xs font-extrabold">إضافة ملف أو تجميعة</h4>
                      <select
                        value={newResource.course_id || selectedCourseId || ''}
                        onChange={(e) =>
                          setNewResource({ ...newResource, course_id: e.target.value })
                        }
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">اختاري المادة...</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newResource.category}
                        onChange={(e) =>
                          setNewResource({ ...newResource, category: e.target.value })
                        }
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      >
                        <option>فاينل</option>
                        <option>مد</option>
                        <option>تجميعات</option>
                        <option>ملخصات</option>
                        <option>شروحات</option>
                        <option>نماذج اختبارات</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="عنوان الملف"
                        value={newResource.title}
                        onChange={(e) =>
                          setNewResource({ ...newResource, title: e.target.value })
                        }
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-700 bg-emerald-50/40 p-2 text-xs font-bold text-emerald-900">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{resourceFile ? resourceFile.name : 'رفع ملف PDF / Word'}</span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                          onChange={(e) => setResourceFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="أو ضعي رابطاً / نص ملخص"
                        value={newResource.url_or_text}
                        onChange={(e) =>
                          setNewResource({ ...newResource, url_or_text: e.target.value })
                        }
                        className="w-full rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={resourceUploading}
                        className="w-full rounded-xl bg-emerald-900 py-2 text-xs font-bold text-white"
                      >
                        {resourceUploading ? 'جاري النشر...' : 'نشر الملف'}
                      </button>
                    </form>
                  </div>
                )}

                {/* تبويب مراجعة الطلبات واعتماد نشرها */}
                {adminTab === 'requests' && (
                  <div className="space-y-2.5">
                    {requests.length === 0 ? (
                      <p className="py-6 text-center text-xs text-stone-400">لا توجد طلبات حالياً.</p>
                    ) : (
                      requests.map((req) => (
                        <div key={req.id} className="rounded-xl border border-stone-200 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold">
                              {req.title} ({req.course_code})
                            </span>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-bold">
                              {req.status}
                            </span>
                          </div>
                          {req.file_name && (
                            <p className="mt-1 font-bold text-emerald-800">
                              ملف مرفق: {req.file_name}
                            </p>
                          )}
                          <p className="mt-1 text-stone-600">{req.details}</p>
                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={() => handleApproveAndPublish(req)}
                              className="rounded-lg bg-emerald-800 px-3 py-1 font-bold text-white"
                            >
                              اعتماد ونشر في المادة
                            </button>
                            <button
                              onClick={() => handleRejectRequest(req.id)}
                              className="rounded-lg bg-red-600 px-3 py-1 font-bold text-white"
                            >
                              رفض
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* تبويب تغيير كلمة مرور المشرفة */}
                {adminTab === 'security' && (
                  <form onSubmit={handleChangeAdminPassword} className="space-y-3">
                    <p className="text-xs text-stone-600">
                      أدخلي كلمة المرور الجديدة لحساب المشرفة (6 خانات على الأقل) لحفظها مباشرة في Supabase:
                    </p>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="كلمة المرور الجديدة"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white"
                    >
                      تحديث كلمة مرور المشرفة
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}