/*
# Seed levels, categories, full study plan, and default settings

1. Seed Data
- `levels`: the 9 rows (levels 1-8 + elective) with explicit ids and positions.
- `categories`: the 4 default slots (midterm, final, summary, homework).
- `courses`: the full default study plan (all courses per level). The courses table uses uuid primary keys, so stable text slugs are stored in a new unique column `slug` used for idempotent seeding and deep links.
- `settings`: one row 'main' with branding, appearance and default supervisor PIN (1234).

2. Schema Changes
- Add `slug text UNIQUE` to `courses` (nullable, no data loss).

3. Security
- No policy changes; tables already have RLS + public policies from the previous migration.
*/

ALTER TABLE courses ADD COLUMN IF NOT EXISTS slug text UNIQUE;

INSERT INTO levels (id, name, type, position) VALUES
  ('lvl_1', 'المستوى الأول', 'mandatory', 1),
  ('lvl_2', 'المستوى الثاني', 'mandatory', 2),
  ('lvl_3', 'المستوى الثالث', 'mandatory', 3),
  ('lvl_4', 'المستوى الرابع', 'mandatory', 4),
  ('lvl_5', 'المستوى الخامس', 'mandatory', 5),
  ('lvl_6', 'المستوى السادس', 'mandatory', 6),
  ('lvl_7', 'المستوى السابع', 'mandatory', 7),
  ('lvl_8', 'المستوى الثامن', 'mandatory', 8),
  ('lvl_elective', 'المواد الاختيارية', 'elective', 9)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, label, position) VALUES
  ('midterm', 'ميد', 1),
  ('final', 'فاينل', 2),
  ('summary', 'ملخص', 3),
  ('quizzes', 'واجب', 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (slug, level_id, code, title, notes, position) VALUES
  ('c_101_isl', 'lvl_1', '101 سلم', 'المدخل إلى الثقافة الإسلامية', '', 1),
  ('c_101_arb', 'lvl_1', '101 عرب', 'المهارات اللغوية', '', 2),
  ('c_160_eng', 'lvl_1', '160 انجل', 'قراءة (1)', '', 3),
  ('c_170_eng', 'lvl_1', '170 انجل', 'استماع ومحادثة (1)', '', 4),
  ('c_180_eng', 'lvl_1', '180 انجل', 'كتابة (1)', '', 5),
  ('c_182_eng', 'lvl_1', '182 انجل', 'قواعد اللغة الإنجليزية', '', 6),
  ('c_101_ai', 'lvl_2', '101 عال', 'مقدمة في مفاهيم وتطبيقات الذكاء الاصطناعي', '', 1),
  ('c_1400_com', 'lvl_2', '1400 علم', 'مهارات الاتصال', '', 2),
  ('c_164_eng', 'lvl_2', '164 انجل', 'قراءة (2)', '', 3),
  ('c_171_eng', 'lvl_2', '171 انجل', 'استماع ومحادثة (2)', '', 4),
  ('c_181_eng', 'lvl_2', '181 انجل', 'كتابة (2)', '', 5),
  ('c_183_eng', 'lvl_2', '183 انجل', 'قواعد اللغة الإنجليزية المتقدمة', '', 6),
  ('c_102_isl', 'lvl_3', '102 سلم', 'الإسلام وبناء المجتمع', '', 1),
  ('c_103_arb', 'lvl_3', '103 عرب', 'التحرير العربي', '', 2),
  ('c_210_eng', 'lvl_3', '210 انجل', 'مدخل إلى علم اللغة', '', 3),
  ('c_250_eng', 'lvl_3', '250 انجل', 'مدخل إلى الأدب', '', 4),
  ('c_262_eng', 'lvl_3', '262 انجل', 'قراءة (3)', '', 5),
  ('c_272_eng', 'lvl_3', '272 انجل', 'استماع ومحادثة (3)', '', 6),
  ('c_284_eng', 'lvl_3', '284 انجل', 'كتابة (3)', '', 7),
  ('c_220_eng', 'lvl_4', '220 انجل', 'علم اللغة التطبيقي', '', 1),
  ('c_230_eng', 'lvl_4', '230 انجل', 'مدخل إلى الترجمة', '', 2),
  ('c_251_eng', 'lvl_4', '251 انجل', 'الأدب الإنجليزي', '', 3),
  ('c_263_eng', 'lvl_4', '263 انجل', 'قراءة (4)', '', 4),
  ('c_273_eng', 'lvl_4', '273 انجل', 'استماع ومحادثة (4)', '', 5),
  ('c_285_eng', 'lvl_4', '285 انجل', 'كتابة (4)', '', 6),
  ('c_103_isl', 'lvl_5', '103 سلم', 'أسس النظام الاقتصادي في الإسلام', '', 1),
  ('c_311_eng', 'lvl_5', '311 انجل', 'الصوتيات والفونولوجيا', '', 2),
  ('c_321_eng', 'lvl_5', '321 انجل', 'اكتساب اللغة الثانية', '', 3),
  ('c_331_eng', 'lvl_5', '331 انجل', 'الترجمة من الإنجليزية إلى العربية', '', 4),
  ('c_340_eng', 'lvl_5', '340 انجل', 'الشعر', '', 5),
  ('c_341_eng', 'lvl_5', '341 انجل', 'الدراما', '', 6),
  ('c_106_isl', 'lvl_6', '106 سلم', 'السيرة النبوية', '', 1),
  ('c_322_eng', 'lvl_6', '322 انجل', 'علم اللغة الاجتماعي', '', 2),
  ('c_332_eng', 'lvl_6', '332 انجل', 'الترجمة من العربية إلى الإنجليزية', '', 3),
  ('c_342_eng', 'lvl_6', '342 انجل', 'الرواية', '', 4),
  ('c_390_eng', 'lvl_6', '390 انجل', 'مناهج البحث', '', 5),
  ('c_400_eng', 'lvl_7', '400 انجل', 'التدريب الميداني', '', 1),
  ('c_412_eng', 'lvl_7', '412 انجل', 'النحو والصرف', '', 2),
  ('c_413_eng', 'lvl_7', '413 انجل', 'علم الدلالة', '', 3),
  ('c_433_eng', 'lvl_7', '433 انجل', 'استخدام التقنية في الترجمة', '', 4),
  ('c_452_eng', 'lvl_7', '452 انجل', 'الأدب الأمريكي', '', 5),
  ('c_414_eng', 'lvl_8', '414 انجل', 'التداولية وتحليل الخطاب', '', 1),
  ('c_423_eng', 'lvl_8', '423 انجل', 'علم اللغة النفسي', '', 2),
  ('c_434_eng', 'lvl_8', '434 انجل', 'الترجمة الفورية', '', 3),
  ('c_453_eng', 'lvl_8', '453 انجل', 'الأدب الحديث', '', 4),
  ('c_491_eng', 'lvl_8', '491 انجل', 'مشروع التخرج', '', 5),
  ('c_315_eng', 'lvl_elective', '315 انجل', 'تاريخ اللغة الإنجليزية', 'مقرر اختياري', 1),
  ('c_324_eng', 'lvl_elective', '324 انجل', 'تدريس الإنجليزية كلغة ثانية', 'مقرر اختياري', 2),
  ('c_325_eng', 'lvl_elective', '325 انجل', 'تعلم اللغة باستخدام الحاسب', 'مقرر اختياري', 3),
  ('c_343_eng', 'lvl_elective', '343 انجل', 'القصة القصيرة', 'مقرر اختياري', 4),
  ('c_416_eng', 'lvl_elective', '416 انجل', 'علم اللغة المقارن', 'مقرر اختياري', 5),
  ('c_417_eng', 'lvl_elective', '417 انجل', 'موضوعات في علم اللغة', 'مقرر اختياري', 6),
  ('c_435_eng', 'lvl_elective', '435 انجل', 'الترجمة القانونية', 'مقرر اختياري', 7),
  ('c_444_eng', 'lvl_elective', '444 انجل', 'الأدب المقارن', 'مقرر اختياري', 8),
  ('c_445_eng', 'lvl_elective', '445 انجل', 'أدب الديستوبيا', 'مقرر اختياري', 9),
  ('c_454_eng', 'lvl_elective', '454 انجل', 'النقد الأدبي المعاصر', 'مقرر اختياري', 10),
  ('c_455_eng', 'lvl_elective', '455 انجل', 'الأدب المعاصر', 'مقرر اختياري', 11),
  ('c_456_eng', 'lvl_elective', '456 انجل', 'الدراسات السينمائية', 'مقرر اختياري', 12)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO settings (key, value) VALUES (
  'main',
  '{
    "branding": {
      "universityName": "جامعة الأمير سطام بن عبدالعزيز",
      "platformName": "منصة تجميعات قسم اللغة الإنجليزية",
      "subtitle": "كلية الآداب والعلوم • الخطة الدراسية والملخصات",
      "footerText": "جامعة الأمير سطام بن عبدالعزيز • قسم اللغة الإنجليزية — منصة تجميعات وملخصات الطالبات",
      "emoji": "🎓",
      "bannerEnabled": true,
      "bannerText": "مرحباً بطالبات قسم اللغة الإنجليزية بجامعة الأمير سطام — اختاري المستوى لعرض مقرراته وتجميعاته.",
      "bannerBg": "#fef3c7",
      "bannerColor": "#78350f",
      "peakEnabled": true,
      "peakText": "تنبيه موسم الاختبارات: شاركي ملخصاتكِ وتجميعات الميد والفاينل عبر إرسال طلب للمشرفة لتعم الفائدة على زميلاتكِ."
    },
    "appearance": {
      "primary": "#0f4c4c",
      "accent": "#c59b27",
      "bg": "#f6f5f0",
      "card": "#ffffff",
      "font": "system-ui, -apple-system, \"Segoe UI\", Tahoma, Arial, sans-serif",
      "fontSize": "16px"
    },
    "adminPin": "1234"
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
