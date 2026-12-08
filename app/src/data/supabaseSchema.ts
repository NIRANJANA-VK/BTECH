export const SUPABASE_POSTGRES_SCHEMA_SQL = `-- ============================================================================
-- ACADMETRIX: MULTI-INSTITUTION B.TECH ADMISSION & ANALYTICS PLATFORM
-- Complete Supabase PostgreSQL Schema, Indexes, Realtime & RLS Policies
-- ============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Custom Enumerated Types
DO $$ BEGIN
  CREATE TYPE department_code AS ENUM ('CSE', 'CSDS', 'CSBS', 'CE', 'MECH', 'EC', 'EEE');
  CREATE TYPE portal_id AS ENUM ('ADMISSION', 'CSE', 'CSDS', 'CSBS', 'CE', 'MECH', 'EC', 'EEE', 'DASHBOARD');
  CREATE TYPE list_type AS ENUM ('REGULAR', 'WL');
  CREATE TYPE admission_category AS ENUM ('Merit', 'Management', 'NRI');
  CREATE TYPE board_type AS ENUM ('CBSE', 'State', 'ICSE', 'Other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 3. Institutions Table (Multi-Tenant Root)
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  college_name TEXT NOT NULL UNIQUE,
  college_code TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT '',
  active_session_year TEXT NOT NULL DEFAULT '2026-27',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Portal Credentials Table (9 Admin Portals per Institution)
CREATE TABLE IF NOT EXISTS public.portal_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  portal portal_id NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL, -- Stored hashed with pgcrypto crypt(..., gen_salt('bf'))
  last_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (institution_id, portal)
);

-- 5. Student Records Table (Auto-Synced between ADMISSION and 7 Department Portals)
CREATE TABLE IF NOT EXISTS public.student_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_year TEXT NOT NULL DEFAULT '2026-27',
  department department_code NOT NULL,
  list_type list_type NOT NULL DEFAULT 'REGULAR',
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  category admission_category NOT NULL DEFAULT 'Merit',
  whatsapp_no TEXT NOT NULL DEFAULT '',
  board board_type NOT NULL DEFAULT 'CBSE',
  physics_marks NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (physics_marks >= 0 AND physics_marks <= 100),
  chemistry_marks NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (chemistry_marks >= 0 AND chemistry_marks <= 100),
  maths_marks NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (maths_marks >= 0 AND maths_marks <= 100),
  total_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  is_total_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
  plus_two_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (plus_two_percent >= 0 AND plus_two_percent <= 100),
  keam_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  keam_rank INTEGER NOT NULL DEFAULT 0,
  remarks TEXT NOT NULL DEFAULT '',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Archived Sessions Table (Read-Only Historical Snapshots)
CREATE TABLE IF NOT EXISTS public.archived_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  session_year TEXT NOT NULL,
  archived_by portal_id NOT NULL DEFAULT 'DASHBOARD',
  notes TEXT NOT NULL DEFAULT '',
  student_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Internal Administrative Communication Channel (Supabase Realtime)
CREATE TABLE IF NOT EXISTS public.admin_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  sender_portal portal_id NOT NULL,
  recipient_portal TEXT NOT NULL, -- 'ALL', 'ADMISSION', 'CSE', etc.
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Normal',
  read_by TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_students_inst_dept_list
  ON public.student_records (institution_id, session_year, department, list_type);
CREATE INDEX IF NOT EXISTS idx_students_inst_category
  ON public.student_records (institution_id, category);
CREATE INDEX IF NOT EXISTS idx_students_keam_rank
  ON public.student_records (institution_id, department, keam_rank ASC);
CREATE INDEX IF NOT EXISTS idx_messages_inst_created
  ON public.admin_messages (institution_id, created_at DESC);

-- 9. Auto-Calculate PCM Total Marks Trigger
CREATE OR REPLACE FUNCTION public.trg_compute_pcm_total()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT NEW.is_total_manual_override THEN
    NEW.total_marks := COALESCE(NEW.physics_marks, 0) + COALESCE(NEW.chemistry_marks, 0) + COALESCE(NEW.maths_marks, 0);
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS before_student_upsert_pcm ON public.student_records;
CREATE TRIGGER before_student_upsert_pcm
  BEFORE INSERT OR UPDATE ON public.student_records
  FOR EACH ROW EXECUTE FUNCTION public.trg_compute_pcm_total();

-- 10. Row-Level Security (RLS) for Strict Multi-Institution Isolation
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archived_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_messages ENABLE ROW LEVEL SECURITY;

-- Helper function reading institution_id from JWT claim or session header
CREATE OR REPLACE FUNCTION public.current_institution_id()
RETURNS UUID AS $$
  SELECT NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'institution_id', '')::UUID;
$$ LANGUAGE sql STABLE;

CREATE POLICY "Institution isolation on institutions"
  ON public.institutions FOR ALL
  USING (id = public.current_institution_id());

CREATE POLICY "Institution isolation on portal_credentials"
  ON public.portal_credentials FOR ALL
  USING (institution_id = public.current_institution_id());

CREATE POLICY "Institution isolation on student_records"
  ON public.student_records FOR ALL
  USING (institution_id = public.current_institution_id())
  WITH CHECK (institution_id = public.current_institution_id());

CREATE POLICY "Institution isolation on archived_sessions"
  ON public.archived_sessions FOR ALL
  USING (institution_id = public.current_institution_id())
  WITH CHECK (institution_id = public.current_institution_id());

CREATE POLICY "Institution isolation on admin_messages"
  ON public.admin_messages FOR ALL
  USING (institution_id = public.current_institution_id())
  WITH CHECK (institution_id = public.current_institution_id());

-- 11. Secure Password Verification & Update RPC (pgcrypto bcrypt)
CREATE OR REPLACE FUNCTION public.change_portal_password(
  p_institution_id UUID,
  p_portal portal_id,
  p_old_password TEXT,
  p_new_password TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_stored_hash TEXT;
BEGIN
  SELECT password_hash INTO v_stored_hash
  FROM public.portal_credentials
  WHERE institution_id = p_institution_id AND portal = p_portal;

  IF v_stored_hash IS NULL OR v_stored_hash != crypt(p_old_password, v_stored_hash) THEN
    RAISE EXCEPTION 'Invalid old password';
  END IF;

  UPDATE public.portal_credentials
  SET password_hash = crypt(p_new_password, gen_salt('bf')),
      last_changed_at = NOW()
  WHERE institution_id = p_institution_id AND portal = p_portal;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Enable Supabase Realtime for Live Sync & Messaging
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_messages;
`;
