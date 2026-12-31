-- Centralized Form Management CRM Schema for LearnDepth Academy
-- Run this in your Supabase SQL Editor to enable centralized Form Management CRM.

CREATE SEQUENCE IF NOT EXISTS public.form_submission_seq START 1001;

CREATE TABLE IF NOT EXISTS public.form_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_code TEXT UNIQUE NOT NULL DEFAULT ('LD-FRM-' || LPAD(nextval('public.form_submission_seq')::text, 4, '0')),
  form_id TEXT NOT NULL,
  form_category TEXT NOT NULL CHECK (
    form_category IN ('university', 'corporate-training', 'hire-with-us', 'partnership', 'other')
  ),
  source_page TEXT,
  submitter_name TEXT NOT NULL,
  organization TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'New' CHECK (
    status IN (
      'New',
      'Under Review',
      'Contacted',
      'Meeting Scheduled',
      'In Discussion',
      'Proposal Sent',
      'Converted',
      'Rejected',
      'Closed'
    )
  ),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (
    priority IN ('Low', 'Medium', 'High', 'Urgent')
  ),
  assigned_admin_id UUID,
  assigned_admin_name TEXT,
  assigned_admin_email TEXT,
  internal_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  follow_ups JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_follow_up_at TIMESTAMPTZ,
  activity_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  legacy_table TEXT,
  legacy_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast CRM filtering, sorting, and notification queries
CREATE INDEX IF NOT EXISTS idx_form_submissions_category ON public.form_submissions (form_category);
CREATE INDEX IF NOT EXISTS idx_form_submissions_status ON public.form_submissions (status);
CREATE INDEX IF NOT EXISTS idx_form_submissions_created_at ON public.form_submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_form_submissions_assigned_admin ON public.form_submissions (assigned_admin_id);
CREATE INDEX IF NOT EXISTS idx_form_submissions_is_read ON public.form_submissions (is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_form_submissions_next_followup ON public.form_submissions (next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_form_submissions_legacy_unique
  ON public.form_submissions (legacy_table, legacy_id)
  WHERE legacy_table IS NOT NULL AND legacy_id IS NOT NULL;

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_form_submissions_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_form_submissions_updated ON public.form_submissions;
CREATE TRIGGER on_form_submissions_updated
  BEFORE UPDATE ON public.form_submissions
  FOR EACH ROW EXECUTE FUNCTION public.handle_form_submissions_updated_at();

-- Enable Row Level Security (RLS)
ALTER TABLE public.form_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on form_submissions" ON public.form_submissions;
CREATE POLICY "Allow public insert on form_submissions"
  ON public.form_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'New');

DROP POLICY IF EXISTS "Allow authenticated read on form_submissions" ON public.form_submissions;
CREATE POLICY "Allow authenticated read on form_submissions"
  ON public.form_submissions
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow authenticated update on form_submissions" ON public.form_submissions;
CREATE POLICY "Allow authenticated update on form_submissions"
  ON public.form_submissions
  FOR UPDATE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow authenticated delete on form_submissions" ON public.form_submissions;
CREATE POLICY "Allow authenticated delete on form_submissions"
  ON public.form_submissions
  FOR DELETE
  TO authenticated
  USING (true);

-- Idempotent backfill from existing enquiry tables (safe to re-run)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'program_enquiries') THEN
    INSERT INTO public.form_submissions (
      form_id, form_category, source_page, submitter_name, organization, email, phone,
      payload, status, priority, activity_history, is_read, legacy_table, legacy_id, created_at, updated_at
    )
    SELECT
      CASE
        WHEN pe.program_id = 'university-partnership' THEN 'university_partnership'
        WHEN LOWER(COALESCE(pe.program_id, '') || ' ' || COALESCE(pe.program_name, '')) LIKE '%corporate%' THEN 'corporate_training'
        ELSE 'program_enquiry'
      END,
      CASE
        WHEN pe.program_id = 'university-partnership' THEN 'university'
        WHEN LOWER(COALESCE(pe.program_id, '') || ' ' || COALESCE(pe.program_name, '')) LIKE '%corporate%' THEN 'corporate-training'
        ELSE 'other'
      END,
      COALESCE(pe.source, 'Website - Program Enquiry'),
      COALESCE(pe.full_name, 'Unknown'),
      pe.college,
      COALESCE(pe.email, ''),
      pe.phone,
      jsonb_build_object(
        'full_name', pe.full_name,
        'email', pe.email,
        'phone', pe.phone,
        'college', pe.college,
        'qualification', pe.qualification,
        'graduation_year', pe.graduation_year,
        'program_id', pe.program_id,
        'program_name', pe.program_name,
        'learning_preference', pe.learning_preference,
        'preferred_batch', pe.preferred_batch,
        'current_status', pe.current_status,
        'enquiry_reason', pe.enquiry_reason,
        'message', pe.message
      ),
      CASE pe.lead_status
        WHEN 'New' THEN 'New'
        WHEN 'Contacted' THEN 'Contacted'
        WHEN 'In Progress' THEN 'In Discussion'
        WHEN 'Converted' THEN 'Converted'
        WHEN 'Closed' THEN 'Closed'
        ELSE 'Under Review'
      END,
      CASE WHEN pe.priority IN ('Low', 'Medium', 'High', 'Urgent') THEN pe.priority ELSE 'Medium' END,
      COALESCE(pe.activity_history, '[]'::jsonb),
      true,
      'program_enquiries',
      pe.id,
      COALESCE(pe.created_at, now()),
      COALESCE(pe.updated_at, now())
    FROM public.program_enquiries pe
    ON CONFLICT (legacy_table, legacy_id) WHERE legacy_table IS NOT NULL AND legacy_id IS NOT NULL DO NOTHING;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'hire_from_us_leads') THEN
    INSERT INTO public.form_submissions (
      form_id, form_category, source_page, submitter_name, organization, email, phone,
      payload, status, priority, is_read, legacy_table, legacy_id, created_at, updated_at
    )
    SELECT
      'hire_with_us',
      'hire-with-us',
      'Website - Hire From Us',
      COALESCE(hl.recruiter_name, 'Unknown'),
      hl.company_name,
      COALESCE(hl.work_email, ''),
      hl.phone,
      to_jsonb(hl) - 'id' - 'created_at' - 'updated_at' - 'status' - 'priority' - 'assigned_to' - 'admin_notes' - 'last_contacted_at',
      CASE hl.status
        WHEN 'New' THEN 'New'
        WHEN 'Contacted' THEN 'Contacted'
        WHEN 'Requirement Discussed' THEN 'In Discussion'
        WHEN 'Candidates Shared' THEN 'Proposal Sent'
        WHEN 'Interview Scheduled' THEN 'Meeting Scheduled'
        WHEN 'Hiring in Progress' THEN 'In Discussion'
        WHEN 'Closed' THEN 'Closed'
        WHEN 'Not Interested' THEN 'Rejected'
        ELSE 'Under Review'
      END,
      CASE WHEN hl.priority IN ('Low', 'Medium', 'High', 'Urgent') THEN hl.priority ELSE 'Medium' END,
      true,
      'hire_from_us_leads',
      hl.id,
      COALESCE(hl.created_at, now()),
      COALESCE(hl.created_at, now())
    FROM public.hire_from_us_leads hl
    ON CONFLICT (legacy_table, legacy_id) WHERE legacy_table IS NOT NULL AND legacy_id IS NOT NULL DO NOTHING;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'internship_enquiries') THEN
    INSERT INTO public.form_submissions (
      form_id, form_category, source_page, submitter_name, organization, email, phone,
      payload, status, priority, is_read, legacy_table, legacy_id, created_at, updated_at
    )
    SELECT
      'internship_enquiry',
      'other',
      COALESCE(ie.source_page, 'Website - Internship Enquiry'),
      COALESCE(ie.full_name, 'Unknown'),
      ie.college,
      COALESCE(ie.email, ''),
      ie.phone,
      jsonb_build_object(
        'full_name', ie.full_name,
        'email', ie.email,
        'phone', ie.phone,
        'college', ie.college,
        'current_year', ie.current_year,
        'interested_internship', ie.interested_internship,
        'message', ie.message
      ),
      CASE ie.status
        WHEN 'New' THEN 'New'
        WHEN 'Contacted' THEN 'Contacted'
        WHEN 'Converted' THEN 'Converted'
        WHEN 'Closed' THEN 'Closed'
        ELSE 'Under Review'
      END,
      CASE WHEN ie.priority IN ('Low', 'Medium', 'High', 'Urgent') THEN ie.priority ELSE 'Medium' END,
      true,
      'internship_enquiries',
      ie.id,
      COALESCE(ie.created_at, now()),
      COALESCE(ie.updated_at, now())
    FROM public.internship_enquiries ie
    ON CONFLICT (legacy_table, legacy_id) WHERE legacy_table IS NOT NULL AND legacy_id IS NOT NULL DO NOTHING;
  END IF;
END $$;
