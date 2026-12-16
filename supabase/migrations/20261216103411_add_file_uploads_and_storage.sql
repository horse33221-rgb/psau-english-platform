/*
# File uploads, storage buckets, tab categories, and runtime config

1. Schema Changes
- `resources`: add file attachment columns — file_path (path in course-files bucket), file_name, file_size (bigint), file_type (mime/extension).
- `requests`: add file attachment columns — file_path (path in pending-uploads bucket), file_name, file_size, file_type.
- `categories`: add hidden boolean (default false) so the supervisor can show/hide slots.

2. New Storage Buckets
- `course-files` (public): approved files published for everyone; public read.
- `pending-uploads` (private): student-submitted files awaiting review; anon can upload, only authenticated (supervisor) can read.

3. Seed Data
- Add the requested tab categories: تجميعات، شروحات، نماذج اختبارات (existing ميد/فاينل/ملخص/واجب kept).

4. Security
- Storage RLS policies: public read on course-files; authenticated full CRUD on course-files (supervisor publishes); anon+authenticated can upload to pending-uploads; authenticated can read pending-uploads for review.
- No table policy changes (tables keep their existing public single-tenant policies).
*/

ALTER TABLE resources ADD COLUMN IF NOT EXISTS file_path text NOT NULL DEFAULT '';
ALTER TABLE resources ADD COLUMN IF NOT EXISTS file_name text NOT NULL DEFAULT '';
ALTER TABLE resources ADD COLUMN IF NOT EXISTS file_size bigint NOT NULL DEFAULT 0;
ALTER TABLE resources ADD COLUMN IF NOT EXISTS file_type text NOT NULL DEFAULT '';

ALTER TABLE requests ADD COLUMN IF NOT EXISTS file_path text NOT NULL DEFAULT '';
ALTER TABLE requests ADD COLUMN IF NOT EXISTS file_name text NOT NULL DEFAULT '';
ALTER TABLE requests ADD COLUMN IF NOT EXISTS file_size bigint NOT NULL DEFAULT 0;
ALTER TABLE requests ADD COLUMN IF NOT EXISTS file_type text NOT NULL DEFAULT '';

ALTER TABLE categories ADD COLUMN IF NOT EXISTS hidden boolean NOT NULL DEFAULT false;

INSERT INTO storage.buckets (id, name, public) VALUES
  ('course-files', 'course-files', true),
  ('pending-uploads', 'pending-uploads', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_course_files" ON storage.objects;
CREATE POLICY "public_read_course_files" ON storage.objects FOR SELECT
TO anon, authenticated USING (bucket_id = 'course-files');

DROP POLICY IF EXISTS "auth_upload_course_files" ON storage.objects;
CREATE POLICY "auth_upload_course_files" ON storage.objects FOR INSERT
TO authenticated WITH CHECK (bucket_id = 'course-files');

DROP POLICY IF EXISTS "auth_update_course_files" ON storage.objects;
CREATE POLICY "auth_update_course_files" ON storage.objects FOR UPDATE
TO authenticated USING (bucket_id = 'course-files') WITH CHECK (bucket_id = 'course-files');

DROP POLICY IF EXISTS "auth_delete_course_files" ON storage.objects;
CREATE POLICY "auth_delete_course_files" ON storage.objects FOR DELETE
TO authenticated USING (bucket_id = 'course-files');

DROP POLICY IF EXISTS "anyone_upload_pending" ON storage.objects;
CREATE POLICY "anyone_upload_pending" ON storage.objects FOR INSERT
TO anon, authenticated WITH CHECK (bucket_id = 'pending-uploads');

DROP POLICY IF EXISTS "auth_read_pending" ON storage.objects;
CREATE POLICY "auth_read_pending" ON storage.objects FOR SELECT
TO authenticated USING (bucket_id = 'pending-uploads');

INSERT INTO categories (id, label, position) VALUES
  ('collections', 'تجميعات', 5),
  ('explanations', 'شروحات', 6),
  ('exam_models', 'نماذج اختبارات', 7)
ON CONFLICT (id) DO NOTHING;
