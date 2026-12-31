-- ============================================================================
-- PHASE 2: LEARNDEPTH ACADEMY — COURSE MARKETPLACE & ENROLLMENT SYSTEM
-- Safe, idempotent migration extending Phase 1 schema.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Course Categories
CREATE TABLE IF NOT EXISTS public.course_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_categories_slug ON public.course_categories (slug);
CREATE INDEX IF NOT EXISTS idx_course_categories_status ON public.course_categories (status);

ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active categories" ON public.course_categories;
CREATE POLICY "Anyone can read active categories"
  ON public.course_categories
  FOR SELECT
  TO anon, authenticated
  USING (status = 'active' OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage categories" ON public.course_categories;
CREATE POLICY "Admins manage categories"
  ON public.course_categories
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 2. Courses
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  full_description TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT,
  category_id UUID REFERENCES public.course_categories(id) ON DELETE SET NULL,
  difficulty_level TEXT NOT NULL DEFAULT 'Beginner' CHECK (
    difficulty_level IN ('Beginner', 'Intermediate', 'Advanced')
  ),
  access_type TEXT NOT NULL DEFAULT 'free' CHECK (
    access_type IN ('free', 'paid', 'membership', 'coming_soon')
  ),
  price NUMERIC(10, 2),
  currency TEXT NOT NULL DEFAULT 'INR',
  duration TEXT,
  course_format TEXT DEFAULT 'Self-Paced',
  language TEXT DEFAULT 'English',
  instructor_name TEXT,
  instructor_role TEXT,
  learning_outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  certificate_available BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'published', 'archived')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_slug ON public.courses (slug);
CREATE INDEX IF NOT EXISTS idx_courses_category ON public.courses (category_id);
CREATE INDEX IF NOT EXISTS idx_courses_level ON public.courses (difficulty_level);
CREATE INDEX IF NOT EXISTS idx_courses_access ON public.courses (access_type);
CREATE INDEX IF NOT EXISTS idx_courses_pub_status ON public.courses (publication_status);
CREATE INDEX IF NOT EXISTS idx_courses_featured ON public.courses (is_featured) WHERE is_featured = true;

CREATE OR REPLACE FUNCTION public.handle_courses_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_courses_updated ON public.courses;
CREATE TRIGGER on_courses_updated
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.handle_courses_updated_at();

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read published courses or admin all" ON public.courses;
CREATE POLICY "Read published courses or admin all"
  ON public.courses
  FOR SELECT
  TO anon, authenticated
  USING (publication_status = 'published' OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage courses" ON public.courses;
CREATE POLICY "Admins manage courses"
  ON public.courses
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Course Modules
CREATE TABLE IF NOT EXISTS public.course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_modules_course ON public.course_modules (course_id, display_order);

ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read modules of published courses" ON public.course_modules;
CREATE POLICY "Read modules of published courses"
  ON public.course_modules
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_modules.course_id
        AND c.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS "Admins manage course modules" ON public.course_modules;
CREATE POLICY "Admins manage course modules"
  ON public.course_modules
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 4. Course Lessons (Structure ready for Phase 3 LMS engine)
CREATE TABLE IF NOT EXISTS public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  lesson_type TEXT NOT NULL DEFAULT 'reading' CHECK (
    lesson_type IN ('video', 'reading', 'exercise', 'quiz', 'project')
  ),
  duration TEXT,
  display_order INTEGER NOT NULL DEFAULT 1,
  publication_status TEXT NOT NULL DEFAULT 'published' CHECK (
    publication_status IN ('draft', 'published')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_lessons_module ON public.course_lessons (module_id, display_order);

ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read published lessons of published courses" ON public.course_lessons;
CREATE POLICY "Read published lessons of published courses"
  ON public.course_lessons
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin_user()
    OR (
      publication_status = 'published'
      AND EXISTS (
        SELECT 1
        FROM public.course_modules m
        JOIN public.courses c ON c.id = m.course_id
        WHERE m.id = course_lessons.module_id
          AND c.publication_status = 'published'
      )
    )
  );

DROP POLICY IF EXISTS "Admins manage course lessons" ON public.course_lessons;
CREATE POLICY "Admins manage course lessons"
  ON public.course_lessons
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 5. Extend Phase 1 student_enrollments with course_id & server-side enrollment rules
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.student_enrollments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.student_enrollments DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.student_enrollments
    ADD CONSTRAINT student_enrollments_status_check
    CHECK (status IN ('enrolled', 'in_progress', 'completed', 'cancelled'));
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_enrollments_user_course_id
  ON public.student_enrollments (user_id, course_id)
  WHERE course_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_student_enrollments_course_id
  ON public.student_enrollments (course_id);

-- Replace Phase 1 permissive insert policy with strict server-validated free-course check
DROP POLICY IF EXISTS "Students manage own enrollments" ON public.student_enrollments;
CREATE POLICY "Students enroll only in published free courses"
  ON public.student_enrollments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND course_id IS NOT NULL
    AND status = 'enrolled'
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = student_enrollments.course_id
        AND c.publication_status = 'published'
        AND c.access_type = 'free'
    )
  );

-- Server-side RPC for safe, idempotent free course enrollment
CREATE OR REPLACE FUNCTION public.enroll_in_free_course(p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_user_id UUID;
  v_user_status TEXT;
  v_course public.courses%ROWTYPE;
  v_existing public.student_enrollments%ROWTYPE;
  v_inserted public.student_enrollments%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to enroll.';
  END IF;

  SELECT status INTO v_user_status FROM public.profiles WHERE id = v_user_id;
  IF v_user_status = 'inactive' THEN
    RAISE EXCEPTION 'Account is inactive.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND OR v_course.publication_status <> 'published' THEN
    RAISE EXCEPTION 'Course is not available for enrollment.';
  END IF;

  IF v_course.access_type <> 'free' THEN
    RAISE EXCEPTION 'This course requires paid or membership access.';
  END IF;

  SELECT * INTO v_existing
  FROM public.student_enrollments
  WHERE user_id = v_user_id AND (course_id = v_course.id OR course_slug = v_course.slug)
  LIMIT 1;

  IF FOUND THEN
    IF v_existing.course_id IS NULL THEN
      UPDATE public.student_enrollments
      SET course_id = v_course.id
      WHERE id = v_existing.id
      RETURNING * INTO v_existing;
    END IF;
    RETURN v_existing;
  END IF;

  INSERT INTO public.student_enrollments (
    user_id, course_id, course_slug, course_title, status, progress_percent
  )
  VALUES (
    v_user_id, v_course.id, v_course.slug, v_course.title, 'enrolled', 0
  )
  RETURNING * INTO v_inserted;

  RETURN v_inserted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.enroll_in_free_course(UUID) TO authenticated;

-- 6. Storage bucket for course thumbnails (public read, admin write)
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-thumbnails', 'course-thumbnails', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Course thumbnails publicly readable" ON storage.objects;
CREATE POLICY "Course thumbnails publicly readable"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "Admins manage course thumbnails" ON storage.objects;
CREATE POLICY "Admins manage course thumbnails"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'course-thumbnails' AND public.is_admin_user())
  WITH CHECK (bucket_id = 'course-thumbnails' AND public.is_admin_user());

-- 7. Seed Authentic LearnDepth Academy Categories & Courses (Idempotent)
INSERT INTO public.course_categories (name, slug, description, display_order)
VALUES
  ('Artificial Intelligence & ML', 'ai-ml', 'Artificial Intelligence, Machine Learning, Generative AI, and Automation', 1),
  ('Development', 'development', 'Full Stack Development, Web Engineering, and Software Architecture', 2),
  ('Programming', 'programming', 'Core programming foundations in Python and Java', 3),
  ('Data & Databases', 'data-databases', 'SQL, Data Science, Analytics, and Relational Databases', 4),
  ('Automation', 'automation', 'AI Automation and workflow engineering', 5)
ON CONFLICT (slug) DO NOTHING;

-- Seed 12 real courses from LearnDepth Academy catalog
WITH cats AS (
  SELECT id, slug FROM public.course_categories
)
INSERT INTO public.courses (
  slug, title, short_description, full_description, category_id, difficulty_level,
  access_type, duration, course_format, language, instructor_name, instructor_role,
  learning_outcomes, prerequisites, skills, technologies, certificate_available,
  is_featured, publication_status
)
VALUES
(
  'introduction-to-artificial-intelligence',
  'Introduction to Artificial Intelligence',
  'Explore the fundamentals of Artificial Intelligence, understand how intelligent systems work and discover practical AI applications.',
  'Understand core AI concepts, machine learning workflows, neural network basics, and real-world applications of intelligent systems across industries.',
  (SELECT id FROM cats WHERE slug = 'ai-ml'),
  'Beginner', 'free', '4 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Understand core Artificial Intelligence concepts and terminology","Explore how machine learning and intelligent systems make decisions","Identify real-world AI use cases across industries","Prepare for deeper study in Machine Learning and Generative AI"]'::jsonb,
  '[]'::jsonb,
  '["AI Fundamentals","Problem Solving","AI Use Cases"]'::jsonb,
  '["Python","AI Concepts"]'::jsonb,
  true, true, 'published'
),
(
  'introduction-to-python-programming',
  'Introduction to Python Programming',
  'Learn Python fundamentals, write your first programs and build a strong foundation in programming.',
  'Start from zero and build confidence writing clean Python code using variables, control flow, functions, data structures, and problem-solving exercises.',
  (SELECT id FROM cats WHERE slug = 'programming'),
  'Beginner', 'free', '2 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Write clean Python programs using variables, loops, and conditionals","Structure reusable logic with functions and modules","Work with lists, tuples, sets, and dictionaries","Build a strong foundation for Data Science, AI, and Backend Development"]'::jsonb,
  '[]'::jsonb,
  '["Python Syntax","Control Flow","Data Structures","Problem Solving"]'::jsonb,
  '["Python"]'::jsonb,
  true, true, 'published'
),
(
  'introduction-to-sql',
  'Introduction to SQL',
  'Learn how relational databases work and write SQL queries to filter, sort, aggregate, and join data.',
  'Master the foundations of SQL and relational databases. Practice SELECT queries, filtering with WHERE, sorting, aggregations with GROUP BY, and combining tables with JOINs.',
  (SELECT id FROM cats WHERE slug = 'data-databases'),
  'Beginner', 'free', '1 Month', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Understand relational database tables, keys, and schemas","Write SELECT, WHERE, ORDER BY, and LIMIT queries","Summarize datasets using COUNT, SUM, AVG, and GROUP BY","Combine multiple tables using INNER and LEFT JOINs"]'::jsonb,
  '[]'::jsonb,
  '["SQL Querying","Database Fundamentals","Data Aggregation"]'::jsonb,
  '["PostgreSQL","MySQL","SQLite"]'::jsonb,
  true, true, 'published'
),
(
  'introduction-to-full-stack-development',
  'Introduction to Full Stack Development',
  'Discover frontend and backend development, understand how modern web applications work and build your development foundation.',
  'Learn how HTML, CSS, JavaScript, React, backend APIs, and databases fit together to power modern web applications.',
  (SELECT id FROM cats WHERE slug = 'development'),
  'Beginner', 'free', '6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Understand how frontend, backend, and databases communicate","Build structured web pages with HTML, CSS, and JavaScript","Explore REST APIs and server-side application flow","Prepare for full-stack engineering tracks"]'::jsonb,
  '[]'::jsonb,
  '["Web Fundamentals","Frontend Basics","Backend Concepts"]'::jsonb,
  '["HTML","CSS","JavaScript","React"]'::jsonb,
  true, false, 'published'
),
(
  'introduction-to-java-programming',
  'Introduction to Java Programming',
  'Master Java syntax, object-oriented programming principles, and core problem-solving skills.',
  'Build a rock-solid foundation in Java programming covering data types, control structures, OOP concepts, collections, and exception handling.',
  (SELECT id FROM cats WHERE slug = 'programming'),
  'Beginner', 'free', '3-6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Write and compile core Java programs","Apply Object-Oriented Programming (classes, inheritance, polymorphism)","Use Java collections and exception handling","Prepare for Java Full Stack and technical interviews"]'::jsonb,
  '[]'::jsonb,
  '["Core Java","Object-Oriented Programming","Collections"]'::jsonb,
  '["Java"]'::jsonb,
  true, false, 'published'
),
(
  'introduction-to-ai-automation',
  'Introduction to AI Automation',
  'Learn how modern AI workflows and automation tools connect APIs, LLMs, and business processes.',
  'Discover how to design practical AI-powered automations that reduce manual effort across operations, content, and data workflows.',
  (SELECT id FROM cats WHERE slug = 'automation'),
  'Beginner', 'free', '1-2 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Understand AI workflow automation architecture","Connect triggers, APIs, and LLM prompts","Automate repetitive business and productivity tasks"]'::jsonb,
  '[]'::jsonb,
  '["Workflow Design","API Integration","Prompting for Automation"]'::jsonb,
  '["Python","APIs","LLMs"]'::jsonb,
  true, false, 'published'
),
(
  'python',
  'Python Programming',
  'Build practical Python proficiency from core syntax and data structures to real-world scripting and projects.',
  'A complete Python programming track covering data structures, OOP, file workflows, APIs, and practical coding projects.',
  (SELECT id FROM cats WHERE slug = 'programming'),
  'Beginner', 'free', '2 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Master Python data structures and functions","Apply OOP and modular code organization","Work with files, JSON, and external APIs"]'::jsonb,
  '[]'::jsonb,
  '["Python","OOP","Scripting"]'::jsonb,
  '["Python","Git"]'::jsonb,
  true, false, 'published'
),
(
  'python-full-stack-development',
  'Python Full Stack Development',
  'Master Python, backend APIs, databases, and modern frontend development to build production-ready web applications from scratch.',
  'Progress from core Python programming and OOP to building RESTful backends with Django and FastAPI, modeling relational data in PostgreSQL, and crafting interactive frontends with React.',
  (SELECT id FROM cats WHERE slug = 'development'),
  'Intermediate', 'paid', '6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Write clean, modular Python code using functions and OOP","Build scalable REST APIs using Django and FastAPI","Design relational schemas in PostgreSQL","Develop responsive UIs with React","Deploy production-ready apps with Git and Docker"]'::jsonb,
  '["Basic programming familiarity recommended"]'::jsonb,
  '["Full Stack Engineering","REST APIs","Database Design","Frontend Development"]'::jsonb,
  '["Python","Django","FastAPI","React","PostgreSQL","Docker","Git"]'::jsonb,
  true, true, 'published'
),
(
  'full-stack-development',
  'Full Stack Development',
  'Build end-to-end modern web applications covering frontend UI, backend services, databases, and deployment.',
  'Develop complete web applications using React, Node/Python APIs, relational/NoSQL databases, and modern deployment workflows.',
  (SELECT id FROM cats WHERE slug = 'development'),
  'Intermediate', 'paid', '6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Build responsive frontend interfaces with React","Design and implement RESTful backend APIs","Integrate authentication and database persistence"]'::jsonb,
  '["Basic HTML, CSS, and programming logic"]'::jsonb,
  '["Frontend Engineering","Backend APIs","Deployment"]'::jsonb,
  '["React","Node.js","PostgreSQL","Git"]'::jsonb,
  true, false, 'published'
),
(
  'data-science',
  'Data Science Program',
  'Master Python for data analysis, statistics, visualization, SQL, and predictive modeling.',
  'Learn end-to-end data science workflows: cleaning and analyzing data with Pandas and NumPy, querying databases with SQL, visualizing insights, and building predictive models.',
  (SELECT id FROM cats WHERE slug = 'data-databases'),
  'Intermediate', 'paid', '6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Clean, transform, and analyze datasets with Pandas and NumPy","Write analytical SQL queries","Create clear data visualizations","Build and evaluate predictive models"]'::jsonb,
  '["Basic Python or programming familiarity"]'::jsonb,
  '["Data Analysis","Statistics","Data Visualization","Predictive Modeling"]'::jsonb,
  '["Python","Pandas","NumPy","SQL","Scikit-Learn"]'::jsonb,
  true, false, 'published'
),
(
  'machine-learning',
  'Machine Learning Program',
  'Build supervised and unsupervised machine learning models, feature pipelines, and real-world ML projects.',
  'Go deep into regression, classification, clustering, model evaluation, hyperparameter tuning, and deploying machine learning pipelines.',
  (SELECT id FROM cats WHERE slug = 'ai-ml'),
  'Intermediate', 'paid', '6 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Implement supervised and unsupervised ML algorithms","Engineer features and evaluate model performance","Build and deploy end-to-end ML workflows"]'::jsonb,
  '["Python programming and basic statistics"]'::jsonb,
  '["Supervised Learning","Model Evaluation","Feature Engineering"]'::jsonb,
  '["Python","Scikit-Learn","TensorFlow","Pandas"]'::jsonb,
  true, false, 'published'
),
(
  'generative-ai',
  'Generative AI & LLMs Program',
  'Build LLM-powered applications, RAG pipelines, prompt workflows, and agentic AI systems.',
  'Learn how Large Language Models work and build practical Generative AI applications including Retrieval-Augmented Generation (RAG), embeddings, and AI agents.',
  (SELECT id FROM cats WHERE slug = 'ai-ml'),
  'Intermediate', 'paid', '4 Months', 'Self-Paced', 'English', 'Gagan K M', 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
  '["Understand LLM architectures and prompting strategies","Build Retrieval-Augmented Generation (RAG) pipelines","Create tool-using AI agents and LLM applications"]'::jsonb,
  '["Python programming fundamentals"]'::jsonb,
  '["Prompt Engineering","RAG Systems","Agentic AI","LLM Applications"]'::jsonb,
  '["Python","LLMs","Vector Databases"]'::jsonb,
  true, true, 'published'
)
ON CONFLICT (slug) DO NOTHING;

-- Seed initial structured modules & lessons for Python Full Stack Development & Intro courses (idempotent)
DO $$
DECLARE
  v_course_id UUID;
  v_mod1 UUID;
  v_mod2 UUID;
  v_mod3 UUID;
BEGIN
  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'python-full-stack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, title, description, display_order)
    VALUES (v_course_id, 'Python Foundations & Object-Oriented Programming', 'Core Python syntax, OOP design, and error-resilient workflows.', 1)
    RETURNING id INTO v_mod1;
    INSERT INTO public.course_lessons (module_id, title, description, lesson_type, display_order) VALUES
      (v_mod1, 'Core Python & Data Structures', 'Variables, control flow, functions, lists, dictionaries, and clean Pythonic patterns.', 'reading', 1),
      (v_mod1, 'Object-Oriented Design & Modules', 'Classes, inheritance, virtual environments, and package management.', 'reading', 2),
      (v_mod1, 'Error Handling & File Workflows', 'Exception handling, logging, JSON processing, and unit tests.', 'exercise', 3);

    INSERT INTO public.course_modules (course_id, title, description, display_order)
    VALUES (v_course_id, 'Backend APIs with Django, FastAPI & PostgreSQL', 'Relational database design and RESTful API engineering.', 2)
    RETURNING id INTO v_mod2;
    INSERT INTO public.course_lessons (module_id, title, description, lesson_type, display_order) VALUES
      (v_mod2, 'Relational Modeling & SQL Foundations', 'Normalized PostgreSQL schemas, relationships, migrations, and indexed queries.', 'reading', 1),
      (v_mod2, 'RESTful APIs & Authentication', 'CRUD endpoints, validation, and token authentication with Django and FastAPI.', 'project', 2);

    INSERT INTO public.course_modules (course_id, title, description, display_order)
    VALUES (v_course_id, 'Modern React Frontend & Deployment', 'Component architecture, API integration, and Docker deployment.', 3)
    RETURNING id INTO v_mod3;
    INSERT INTO public.course_lessons (module_id, title, description, lesson_type, display_order) VALUES
      (v_mod3, 'Component Architecture & State Management', 'Responsive React interfaces with hooks, routing, and API integration.', 'reading', 1),
      (v_mod3, 'Git Workflows & Docker Deployment', 'Containerize full stack applications with Docker and deploy production builds.', 'project', 2);
  END IF;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'introduction-to-sql';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, title, description, display_order)
    VALUES (v_course_id, 'Introduction to SQL & Relational Databases', 'Core database concepts and your first SQL queries.', 1)
    RETURNING id INTO v_mod1;
    INSERT INTO public.course_lessons (module_id, title, description, lesson_type, display_order) VALUES
      (v_mod1, 'Meet Databases & SQL', 'Understand what databases are, how tables are structured, and what SQL is used for.', 'reading', 1),
      (v_mod1, 'Write Your First SQL', 'Select, filter, limit, sort, and find top/bottom records from tables.', 'exercise', 2),
      (v_mod1, 'Aggregations & Joins', 'Summarize data with GROUP BY and combine tables using JOINs.', 'exercise', 3);
  END IF;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'introduction-to-python-programming';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, title, description, display_order)
    VALUES (v_course_id, 'Getting Started with Python', 'Write your first Python scripts and master foundational building blocks.', 1)
    RETURNING id INTO v_mod1;
    INSERT INTO public.course_lessons (module_id, title, description, lesson_type, display_order) VALUES
      (v_mod1, 'Python Variables & Data Types', 'Numbers, strings, booleans, and input/output basics.', 'reading', 1),
      (v_mod1, 'Conditions, Loops & Functions', 'Control program flow and write reusable functions.', 'exercise', 2),
      (v_mod1, 'Lists & Dictionaries', 'Store, iterate, and transform structured collections in Python.', 'exercise', 3);
  END IF;
END $$;
