export type LevelType = 'mandatory' | 'elective';

export interface Level {
  id: string;
  name: string;
  type: LevelType;
  position: number;
}

export interface Category {
  id: string;
  label: string;
  position: number;
  hidden: boolean;
}

export interface Course {
  id: string;
  slug: string | null;
  level_id: string;
  code: string;
  title: string;
  notes: string;
  position: number;
}

export interface Resource {
  id: string;
  course_id: string;
  title: string;
  category_id: string;
  term: string;
  source_type: string;
  url: string;
  content: string;
  contributor: string;
  pinned: boolean;
  file_path: string;
  file_name: string;
  file_size: number;
  file_type: string;
  created_at: string;
}

export type RequestAction =
  | 'add_resource'
  | 'delete_resource'
  | 'edit_resource'
  | 'add_course'
  | 'delete_course';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface StudentRequest {
  id: string;
  action: RequestAction;
  level_id: string;
  course_id: string;
  target_resource_id: string;
  category_id: string;
  title: string;
  term: string;
  source_type: string;
  url: string;
  content: string;
  sender: string;
  new_course_code: string;
  new_course_title: string;
  status: RequestStatus;
  file_path: string;
  file_name: string;
  file_size: number;
  file_type: string;
  created_at: string;
}

export interface PaymentProof {
  id: string;
  sender_name: string;
  email: string;
  reference: string;
  notes: string;
  paid_for_file?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface Branding {
  universityName: string;
  platformName: string;
  subtitle: string;
  footerText: string;
  emoji: string;
  bannerEnabled: boolean;
  bannerText: string;
  bannerBg: string;
  bannerColor: string;
  peakEnabled: boolean;
  peakText: string;
}

export interface Appearance {
  primary: string;
  accent: string;
  bg: string;
  card: string;
  font: string;
  fontSize: string;
}

export interface AccessConfig {
  feesEnabled: boolean;
  feeAmount: string;
  feePayUrl: string;
  feeInstructions: string;
  bankAccount: string;
  bankHolder: string;
  authEnabled: boolean;
  openDownloads: boolean;
  submissionsEnabled: boolean;
}

export interface FieldsConfigItem {
  id: string;
  label: string;
  visible: boolean;
}

export interface FieldsConfig {
  term: FieldsConfigItem;
  contributor: FieldsConfigItem;
  url: FieldsConfigItem;
  content: FieldsConfigItem;
}

export interface SettingsValue {
  branding: Branding;
  appearance: Appearance;
  access: AccessConfig;
  fields: FieldsConfig;
  adminPin: string;
}

export const DEFAULT_BRANDING: Branding = {
  universityName: 'جامعة الأمير سطام بن عبدالعزيز',
  platformName: 'منصة تجميعات قسم اللغة الإنجليزية',
  subtitle: 'كلية الآداب والعلوم • الخطة الدراسية والملخصات',
  footerText: 'جامعة الأمير سطام بن عبدالعزيز • قسم اللغة الإنجليزية — منصة تجميعات وملخصات الطالبات',
  emoji: '🎓',
  bannerEnabled: true,
  bannerText: 'مرحباً بطالبات قسم اللغة الإنجليزية بجامعة الأمير سطام — اختاري المستوى لعرض مقرراته وتجميعاته.',
  bannerBg: '#fef3c7',
  bannerColor: '#78350f',
  peakEnabled: true,
  peakText: 'تنبيه موسم الاختبارات: شاركي ملخصاتكِ وتجميعات الميد والفاينل عبر إرسال طلب للمشرفة لتعم الفائدة على زميلاتكِ.',
};

export const DEFAULT_APPEARANCE: Appearance = {
  primary: '#0f4c4c',
  accent: '#c59b27',
  bg: '#f6f5f0',
  card: '#ffffff',
  font: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
  fontSize: '16px',
};

export const DEFAULT_ACCESS: AccessConfig = {
  feesEnabled: false,
  feeAmount: '25 ريال',
  feePayUrl: '',
  feeInstructions: 'حوّلي المبلغ ثم أرسلي اسم المحوّلة ورقم المرجع أو آخر 4 أرقام من الحساب.',
  bankAccount: '',
  bankHolder: '',
  authEnabled: false,
  openDownloads: true,
  submissionsEnabled: true,
};

export const DEFAULT_FIELDS: FieldsConfig = {
  term: { id: 'term', label: 'الفصل / السنة', visible: true },
  contributor: { id: 'contributor', label: 'اسم المساهِمة', visible: true },
  url: { id: 'url', label: 'الرابط / الملف', visible: true },
  content: { id: 'content', label: 'المحتوى / الملخص', visible: true },
};
