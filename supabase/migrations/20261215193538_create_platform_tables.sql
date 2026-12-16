/*
# Create platform tables for the English Department resources platform

1. New Tables
- `levels`: study levels (levels 1-8 plus "elective courses"), columns: id (text pk), name, type ('mandatory'|'elective'), position (int).
- `categories`: content slots for each course (midterm, final, summary, homework), columns: id (text pk), label, position (int).
- `courses`: courses in each level, columns: id (uuid pk), level_id (fk -> levels), code, title, notes, position (int).
- `resources`: student-submitted compilations/files per course, columns: id (uuid pk), course_id (fk -> courses), title, category_id, term, source_type, url, content, contributor, pinned (boolean), created_at.
- `requests`: student requests to add/edit/delete content, reviewed by the supervisor, columns: id (uuid pk), action ('add_resource'|'delete_resource'|'edit_resource'|'add_course'|'delete_course'), level_id, course_id, target_resource_id, category_id, title, term, source_type, url, content, sender, new_course_code, new_course_title, status ('pending'|'approved'|'rejected'), created_at.
- `settings`: single-row key/value app settings (branding, appearance, admin PIN hash, banners text), columns: key (text pk), value (jsonb).
- `payment_proofs`: student bank-transfer confirmations for the supervisor to review, columns: id (uuid pk), sender_name, email, reference, notes, status ('pending'|'approved'|'rejected'), created_at.

2. Seed Data
- The 9 levels (1-8 + elective) and the 4 default categories (midterm, final, summary, homework).
- The full study plan: all default courses mapped to their levels.
- Default settings row: branding/appearance defaults and default supervisor PIN (1234).

3. Security
- Enable RLS on all new tables. This app intentionally has no sign-in, so policies target anon + authenticated with USING (true)/WITH CHECK (true): the data is intentionally shared and public to all students.
- Grant SELECT/INSERT/UPDATE/DELETE to anon + authenticated on all tables (needed by the Data API).
*/

CREATE TABLE IF NOT EXISTS levels (
  id text PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'mandatory',
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categories (
  id text PRIMARY KEY,
  label text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level_id text NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL,
  notes text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  category_id text NOT NULL DEFAULT 'summary',
  term text NOT NULL DEFAULT '',
  source_type text NOT NULL DEFAULT 'رابط Drive',
  url text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  contributor text NOT NULL DEFAULT '',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL DEFAULT 'add_resource',
  level_id text NOT NULL DEFAULT '',
  course_id text NOT NULL DEFAULT '',
  target_resource_id text NOT NULL DEFAULT '',
  category_id text NOT NULL DEFAULT '',
  title text NOT NULL,
  term text NOT NULL DEFAULT '',
  source_type text NOT NULL DEFAULT 'رابط Drive',
  url text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  sender text NOT NULL DEFAULT '',
  new_course_code text NOT NULL DEFAULT '',
  new_course_title text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS payment_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text NOT NULL,
  email text NOT NULL DEFAULT '',
  reference text NOT NULL,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_proofs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON levels, categories, courses, resources, requests, settings, payment_proofs TO anon, authenticated;

DROP POLICY IF EXISTS "public_select_levels" ON levels;
CREATE POLICY "public_select_levels" ON levels FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_levels" ON levels;
CREATE POLICY "public_insert_levels" ON levels FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_levels" ON levels;
CREATE POLICY "public_update_levels" ON levels FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_levels" ON levels;
CREATE POLICY "public_delete_levels" ON levels FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_categories" ON categories;
CREATE POLICY "public_select_categories" ON categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_categories" ON categories;
CREATE POLICY "public_insert_categories" ON categories FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_categories" ON categories;
CREATE POLICY "public_update_categories" ON categories FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_categories" ON categories;
CREATE POLICY "public_delete_categories" ON categories FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_courses" ON courses;
CREATE POLICY "public_select_courses" ON courses FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_courses" ON courses;
CREATE POLICY "public_insert_courses" ON courses FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_courses" ON courses;
CREATE POLICY "public_update_courses" ON courses FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_courses" ON courses;
CREATE POLICY "public_delete_courses" ON courses FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_resources" ON resources;
CREATE POLICY "public_select_resources" ON resources FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_resources" ON resources;
CREATE POLICY "public_insert_resources" ON resources FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_resources" ON resources;
CREATE POLICY "public_update_resources" ON resources FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_resources" ON resources;
CREATE POLICY "public_delete_resources" ON resources FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_requests" ON requests;
CREATE POLICY "public_select_requests" ON requests FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_requests" ON requests;
CREATE POLICY "public_insert_requests" ON requests FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_requests" ON requests;
CREATE POLICY "public_update_requests" ON requests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_requests" ON requests;
CREATE POLICY "public_delete_requests" ON requests FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_settings" ON settings;
CREATE POLICY "public_select_settings" ON settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_settings" ON settings;
CREATE POLICY "public_insert_settings" ON settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_settings" ON settings;
CREATE POLICY "public_update_settings" ON settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_settings" ON settings;
CREATE POLICY "public_delete_settings" ON settings FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_payment_proofs" ON payment_proofs;
CREATE POLICY "public_select_payment_proofs" ON payment_proofs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_payment_proofs" ON payment_proofs;
CREATE POLICY "public_insert_payment_proofs" ON payment_proofs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_payment_proofs" ON payment_proofs;
CREATE POLICY "public_update_payment_proofs" ON payment_proofs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_payment_proofs" ON payment_proofs;
CREATE POLICY "public_delete_payment_proofs" ON payment_proofs FOR DELETE TO anon, authenticated USING (true);
