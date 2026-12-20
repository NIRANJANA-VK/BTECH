export const SUPABASE_POSTGRES_SCHEMA_SQL = `-- ============================================================================
-- ACADMETRIX: MULTI-INSTITUTION B.TECH ADMISSION & ANALYTICS PLATFORM
-- Supabase PostgreSQL Schema, Indexes, Realtime, RPCs & RLS Policies
-- ============================================================================

-- 1. Custom Enumerated Types
DO $$ BEGIN
  CREATE TYPE public.department_code AS ENUM ('CSE', 'CSDS', 'CSBS', 'CE', 'MECH', 'EC', 'EEE');
  CREATE TYPE public.portal_id AS ENUM ('ADMISSION', 'CSE', 'CSDS', 'CSBS', 'CE', 'MECH', 'EC', 'EEE', 'DASHBOARD');
  CREATE TYPE public.list_type AS ENUM ('REGULAR', 'WL');
  CREATE TYPE public.admission_category AS ENUM ('Merit', 'Management', 'NRI');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Institutions Table (Multi-Tenant Root)
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_name TEXT NOT NULL UNIQUE,
  college_code TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT '',
  active_session_year TEXT NOT NULL DEFAULT '2026-27',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Portal Credentials Table (9 Admin Portals per Institution)
CREATE TABLE IF NOT EXISTS public.portal_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  portal public.portal_id NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  last_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (institution_id, portal)
);

-- 4. Student Records Table (Auto-Synced between ADMISSION and 7 Department Portals)
CREATE TABLE IF NOT EXISTS public.student_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_year TEXT NOT NULL DEFAULT '2026-27',
  department public.department_code NOT NULL,
  list_type public.list_type NOT NULL DEFAULT 'REGULAR',
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  category public.admission_category NOT NULL DEFAULT 'Merit',
  whatsapp_no TEXT NOT NULL DEFAULT '',
  board TEXT NOT NULL DEFAULT '' CHECK (board IN ('', 'CBSE', 'State', 'ICSE', 'Other')),
  physics_marks NUMERIC(5,2) DEFAULT NULL CHECK (physics_marks IS NULL OR (physics_marks >= 0 AND physics_marks <= 100)),
  chemistry_marks NUMERIC(5,2) DEFAULT NULL CHECK (chemistry_marks IS NULL OR (chemistry_marks >= 0 AND chemistry_marks <= 100)),
  maths_marks NUMERIC(5,2) DEFAULT NULL CHECK (maths_marks IS NULL OR (maths_marks >= 0 AND maths_marks <= 100)),
  total_marks NUMERIC(6,2) DEFAULT NULL CHECK (total_marks IS NULL OR (total_marks >= 0 AND total_marks <= 300)),
  is_total_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
  plus_two_percent NUMERIC(5,2) DEFAULT NULL CHECK (plus_two_percent IS NULL OR (plus_two_percent >= 0 AND plus_two_percent <= 100)),
  keam_score NUMERIC(6,2) DEFAULT NULL CHECK (keam_score IS NULL OR keam_score >= 0),
  keam_rank INTEGER DEFAULT NULL CHECK (keam_rank IS NULL OR keam_rank >= 0),
  remarks TEXT NOT NULL DEFAULT '',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Archived Sessions Table (Read-Only Historical Snapshots)
CREATE TABLE IF NOT EXISTS public.archived_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_year TEXT NOT NULL,
  archived_by public.portal_id NOT NULL DEFAULT 'DASHBOARD',
  notes TEXT NOT NULL DEFAULT '',
  student_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Internal Administrative Communication Channel (Supabase Realtime)
CREATE TABLE IF NOT EXISTS public.admin_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  sender_portal public.portal_id NOT NULL,
  recipient_portal TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Normal', 'Urgent')),
  read_by TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Performance Indexes (including FK indexes)
CREATE INDEX IF NOT EXISTS idx_portal_credentials_inst
  ON public.portal_credentials (institution_id);
CREATE INDEX IF NOT EXISTS idx_students_inst_dept_list
  ON public.student_records (institution_id, session_year, department, list_type);
CREATE INDEX IF NOT EXISTS idx_students_inst_category
  ON public.student_records (institution_id, category);
CREATE INDEX IF NOT EXISTS idx_students_keam_rank
  ON public.student_records (institution_id, department, keam_rank ASC);
CREATE INDEX IF NOT EXISTS idx_archived_sessions_inst
  ON public.archived_sessions (institution_id, archived_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_inst_created
  ON public.admin_messages (institution_id, created_at DESC);

-- 8. Auto-Calculate PCM Total Marks Trigger (preserves NULL when all marks are vacant)
CREATE OR REPLACE FUNCTION public.trg_compute_pcm_total()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NOT NEW.is_total_manual_override THEN
    IF NEW.physics_marks IS NULL AND NEW.chemistry_marks IS NULL AND NEW.maths_marks IS NULL THEN
      NEW.total_marks := NULL;
    ELSE
      NEW.total_marks := COALESCE(NEW.physics_marks, 0) + COALESCE(NEW.chemistry_marks, 0) + COALESCE(NEW.maths_marks, 0);
    END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_student_upsert_pcm ON public.student_records;
CREATE TRIGGER before_student_upsert_pcm
  BEFORE INSERT OR UPDATE ON public.student_records
  FOR EACH ROW EXECUTE FUNCTION public.trg_compute_pcm_total();

-- 9. Grants & Row-Level Security (RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.institutions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_records TO anon, authenticated;
GRANT SELECT, INSERT ON public.archived_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.admin_messages TO anon, authenticated;

-- Protect password_hash column on portal_credentials: expose only safe metadata columns
REVOKE ALL ON public.portal_credentials FROM anon, authenticated;
GRANT SELECT (id, institution_id, portal, username, last_changed_at) ON public.portal_credentials TO anon, authenticated;

ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archived_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read institutions"
  ON public.institutions FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert institutions"
  ON public.institutions FOR INSERT TO anon, authenticated
  WITH CHECK (length(trim(college_name)) > 0 AND length(trim(college_code)) > 0);

CREATE POLICY "Allow update institutions"
  ON public.institutions FOR UPDATE TO anon, authenticated
  USING (id IS NOT NULL)
  WITH CHECK (length(trim(college_name)) > 0 AND length(trim(college_code)) > 0);

CREATE POLICY "Allow read portal metadata"
  ON public.portal_credentials FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Allow read student_records"
  ON public.student_records FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert student_records"
  ON public.student_records FOR INSERT TO anon, authenticated
  WITH CHECK (institution_id IS NOT NULL AND length(trim(name)) > 0);

CREATE POLICY "Allow update student_records"
  ON public.student_records FOR UPDATE TO anon, authenticated
  USING (institution_id IS NOT NULL)
  WITH CHECK (institution_id IS NOT NULL AND length(trim(name)) > 0);

CREATE POLICY "Allow delete student_records"
  ON public.student_records FOR DELETE TO anon, authenticated
  USING (institution_id IS NOT NULL);

CREATE POLICY "Allow read archived_sessions"
  ON public.archived_sessions FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert archived_sessions"
  ON public.archived_sessions FOR INSERT TO anon, authenticated
  WITH CHECK (institution_id IS NOT NULL AND length(trim(session_year)) > 0);

CREATE POLICY "Allow read admin_messages"
  ON public.admin_messages FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert admin_messages"
  ON public.admin_messages FOR INSERT TO anon, authenticated
  WITH CHECK (institution_id IS NOT NULL AND length(trim(subject)) > 0 AND length(trim(body)) > 0);

CREATE POLICY "Allow update admin_messages"
  ON public.admin_messages FOR UPDATE TO anon, authenticated
  USING (institution_id IS NOT NULL)
  WITH CHECK (institution_id IS NOT NULL);

-- 10. Secure Portal Auth, Password Update & Institution Setup RPCs (pgcrypto bcrypt)
CREATE OR REPLACE FUNCTION public.verify_portal_password(
  p_institution_id UUID,
  p_portal public.portal_id,
  p_username TEXT,
  p_password TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username TEXT;
  v_hash TEXT;
BEGIN
  SELECT username, password_hash
  INTO v_username, v_hash
  FROM public.portal_credentials
  WHERE institution_id = p_institution_id AND portal = p_portal;

  IF v_hash IS NULL THEN
    RETURN FALSE;
  END IF;

  IF LOWER(TRIM(v_username)) <> LOWER(TRIM(p_username)) THEN
    RETURN FALSE;
  END IF;

  RETURN v_hash = extensions.crypt(p_password, v_hash);
END;
$$;

CREATE OR REPLACE FUNCTION public.change_portal_password(
  p_institution_id UUID,
  p_portal public.portal_id,
  p_old_password TEXT,
  p_new_password TEXT
) RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_stored_hash TEXT;
  v_updated_at TIMESTAMPTZ;
BEGIN
  IF length(trim(p_new_password)) < 6 THEN
    RAISE EXCEPTION 'New password must be at least 6 characters long';
  END IF;

  SELECT password_hash INTO v_stored_hash
  FROM public.portal_credentials
  WHERE institution_id = p_institution_id AND portal = p_portal;

  IF v_stored_hash IS NULL OR v_stored_hash <> extensions.crypt(p_old_password, v_stored_hash) THEN
    RAISE EXCEPTION 'Invalid old password';
  END IF;

  UPDATE public.portal_credentials
  SET password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf')),
      last_changed_at = NOW()
  WHERE institution_id = p_institution_id AND portal = p_portal
  RETURNING last_changed_at INTO v_updated_at;

  RETURN v_updated_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_institution_workspace(
  p_college_name TEXT,
  p_college_code TEXT,
  p_city TEXT,
  p_active_session_year TEXT,
  p_credentials JSONB
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inst_id UUID;
  v_item JSONB;
  v_portal public.portal_id;
  v_username TEXT;
  v_password TEXT;
BEGIN
  INSERT INTO public.institutions (college_name, college_code, city, active_session_year)
  VALUES (
    TRIM(p_college_name),
    UPPER(TRIM(p_college_code)),
    COALESCE(TRIM(p_city), ''),
    COALESCE(NULLIF(TRIM(p_active_session_year), ''), '2026-27')
  )
  RETURNING id INTO v_inst_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_credentials)
  LOOP
    v_portal := (v_item ->> 'portal')::public.portal_id;
    v_username := TRIM(v_item ->> 'username');
    v_password := TRIM(v_item ->> 'password');

    INSERT INTO public.portal_credentials (institution_id, portal, username, password_hash)
    VALUES (
      v_inst_id,
      v_portal,
      v_username,
      extensions.crypt(v_password, extensions.gen_salt('bf'))
    );
  END LOOP;

  INSERT INTO public.admin_messages (institution_id, sender_portal, recipient_portal, subject, body, priority, read_by)
  VALUES
    (
      v_inst_id,
      'DASHBOARD',
      'ALL',
      'Department Academic Entry Open for All 7 Branches (CSE, CSDS, CSBS, CE, MECH, EC, EEE)',
      'Admission records (Sl. No, Student Name, Phone Number, and Merit/Management/NRI Category) sync from ADMISSION. Each Department Admin must log into their respective portal to enter WhatsApp No, Board, Physics, Chemistry, Maths, Plus Two (%), KEAM Score, KEAM Rank, and Remarks.',
      'Urgent',
      ARRAY['DASHBOARD', 'ADMISSION']
    ),
    (
      v_inst_id,
      'ADMISSION',
      'ALL',
      'Regular & Waiting List (WL) Rosters Synced Across All 7 Branches',
      'All 7 department rosters (CSE, CSDS, CSBS, CE, MECH, EC, EEE) and their WL sub-tabs are synced. Academic mark columns are vacant awaiting respective Department Admin login and entry.',
      'Normal',
      ARRAY['ADMISSION', 'DASHBOARD']
    );

  RETURN v_inst_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_portal_password(UUID, public.portal_id, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.change_portal_password(UUID, public.portal_id, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_institution_workspace(TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- 11. Enable Supabase Realtime for Live Sync & Messaging
ALTER TABLE public.institutions REPLICA IDENTITY FULL;
ALTER TABLE public.student_records REPLICA IDENTITY FULL;
ALTER TABLE public.admin_messages REPLICA IDENTITY FULL;
ALTER TABLE public.archived_sessions REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.institutions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.archived_sessions;
`;
