CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('talent', 'recruiter', 'admin');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'proficiency_level') THEN
    CREATE TYPE proficiency_level AS ENUM ('beginner', 'intermediate', 'expert');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'employment_type') THEN
    CREATE TYPE employment_type AS ENUM ('fulltime', 'parttime', 'contract', 'freelance');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
    CREATE TYPE verification_status AS ENUM ('pending', 'in_review', 'verified', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_type') THEN
    CREATE TYPE document_type AS ENUM (
      'layoff_letter',
      'payslip',
      'offer_letter',
      'employment_contract',
      'id_proof',
      'other'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'company_size') THEN
    CREATE TYPE company_size AS ENUM ('1-10', '11-50', '51-200', '201-500', '501-1000', '1000+');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_plan') THEN
    CREATE TYPE subscription_plan AS ENUM ('free', 'starter', 'pro', 'enterprise');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
    CREATE TYPE subscription_status AS ENUM ('active', 'cancelled', 'expired', 'trialing');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_status') THEN
    CREATE TYPE contact_status AS ENUM ('sent', 'accepted', 'declined', 'expired');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'work_story_status') THEN
    CREATE TYPE work_story_status AS ENUM ('draft', 'published', 'archived');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assessment_status') THEN
    CREATE TYPE assessment_status AS ENUM ('started', 'completed', 'expired', 'reviewed');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cognito_id VARCHAR UNIQUE NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  phone VARCHAR,
  role user_role NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS talent_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR NOT NULL,
  headline VARCHAR(160),
  bio TEXT,
  avatar_url VARCHAR,
  current_location VARCHAR,
  open_to_remote BOOLEAN DEFAULT TRUE,
  open_to_relocation BOOLEAN DEFAULT FALSE,
  availability_weeks INTEGER,
  years_experience INTEGER,
  current_salary INTEGER,
  expected_salary_min INTEGER,
  expected_salary_max INTEGER,
  linkedin_url VARCHAR,
  github_url VARCHAR,
  portfolio_url VARCHAR,
  layoff_reason TEXT,
  laid_off_at DATE,
  is_switcher BOOLEAN DEFAULT FALSE,
  verification_stars SMALLINT DEFAULT 0 CHECK (verification_stars >= 0 AND verification_stars <= 5),
  profile_completion INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR UNIQUE NOT NULL,
  category VARCHAR
);

CREATE TABLE IF NOT EXISTS talent_skills (
  talent_id UUID REFERENCES talent_profiles(id),
  skill_id UUID REFERENCES skills(id),
  years_used INTEGER,
  proficiency proficiency_level,
  PRIMARY KEY (talent_id, skill_id)
);

CREATE TABLE IF NOT EXISTS work_experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id),
  company_name VARCHAR NOT NULL,
  role_title VARCHAR NOT NULL,
  employment_type employment_type,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  was_laid_off_here BOOLEAN DEFAULT FALSE,
  description TEXT,
  achievements TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id),
  title VARCHAR NOT NULL,
  description TEXT,
  tech_stack TEXT[],
  project_url VARCHAR,
  github_url VARCHAR,
  image_url VARCHAR,
  built_at DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id),
  institution VARCHAR NOT NULL,
  degree VARCHAR,
  field_of_study VARCHAR,
  start_year INTEGER,
  end_year INTEGER,
  grade VARCHAR,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id),
  status verification_status DEFAULT 'pending',
  score INTEGER,
  ai_reasoning TEXT,
  reviewed_by UUID REFERENCES users(id),
  rejection_reason TEXT,
  verified_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID REFERENCES verifications(id),
  document_type document_type,
  s3_key VARCHAR NOT NULL,
  file_name VARCHAR,
  file_size INTEGER,
  mime_type VARCHAR,
  is_sensitive BOOLEAN DEFAULT TRUE,
  uploaded_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruiter_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR NOT NULL,
  job_title VARCHAR,
  avatar_url VARCHAR,
  linkedin_url VARCHAR,
  is_verified_recruiter BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  website VARCHAR,
  logo_url VARCHAR,
  industry VARCHAR,
  company_size company_size,
  hq_location VARCHAR,
  description TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruiter_companies (
  recruiter_id UUID REFERENCES recruiter_profiles(id),
  company_id UUID REFERENCES companies(id),
  is_primary BOOLEAN DEFAULT TRUE,
  PRIMARY KEY (recruiter_id, company_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id UUID REFERENCES recruiter_profiles(id),
  plan subscription_plan,
  status subscription_status,
  razorpay_sub_id VARCHAR,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  contact_limit INTEGER,
  contacts_used INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruiter_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id UUID REFERENCES recruiter_profiles(id),
  talent_id UUID REFERENCES talent_profiles(id),
  status contact_status DEFAULT 'sent',
  message TEXT,
  contacted_at TIMESTAMPTZ DEFAULT now(),
  responded_at TIMESTAMPTZ,
  UNIQUE (recruiter_id, talent_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID REFERENCES recruiter_contacts(id),
  sender_id UUID REFERENCES users(id),
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruiter_saved_talent (
  recruiter_id UUID REFERENCES recruiter_profiles(id),
  talent_id UUID REFERENCES talent_profiles(id),
  saved_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (recruiter_id, talent_id)
);

CREATE TABLE IF NOT EXISTS recruiter_visibility_blocks (
  talent_id UUID REFERENCES talent_profiles(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES recruiter_profiles(id) ON DELETE CASCADE,
  reason VARCHAR(240),
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (talent_id, recruiter_id)
);

CREATE TABLE IF NOT EXISTS work_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  story_text VARCHAR(200) NOT NULL,
  status work_story_status DEFAULT 'draft',
  ai_summary TEXT,
  extracted_skills TEXT[] DEFAULT '{}',
  impact_score NUMERIC(5,2),
  embedding_status VARCHAR(32) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id) ON DELETE CASCADE,
  provider VARCHAR(64) DEFAULT 'gemini',
  model_name VARCHAR(128),
  status assessment_status DEFAULT 'started',
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  overall_score NUMERIC(5,2),
  verification_star_awarded SMALLINT CHECK (verification_star_awarded >= 0 AND verification_star_awarded <= 5),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES assessment_sessions(id) ON DELETE CASCADE,
  turn_index INTEGER NOT NULL,
  ai_question_text TEXT,
  ai_question_audio_url VARCHAR,
  candidate_answer_text TEXT,
  candidate_answer_audio_url VARCHAR,
  scored_skill_tags TEXT[] DEFAULT '{}',
  turn_score NUMERIC(5,2),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id UUID REFERENCES recruiter_profiles(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  query_text VARCHAR(240),
  filters JSONB DEFAULT '{}'::jsonb,
  alert_frequency VARCHAR(16) DEFAULT 'weekly',
  is_active BOOLEAN DEFAULT TRUE,
  last_alert_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID REFERENCES talent_profiles(id),
  viewer_id UUID REFERENCES users(id),
  viewed_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  type VARCHAR,
  title VARCHAR,
  body TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_talent_profiles_user_id ON talent_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_talent_profiles_is_published ON talent_profiles(is_published);
CREATE INDEX IF NOT EXISTS idx_verifications_talent_id ON verifications(talent_id);
CREATE INDEX IF NOT EXISTS idx_verifications_status ON verifications(status);
CREATE INDEX IF NOT EXISTS idx_talent_skills_talent_id ON talent_skills(talent_id);
CREATE INDEX IF NOT EXISTS idx_talent_skills_skill_id ON talent_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_work_experiences_talent_id ON work_experiences(talent_id);
CREATE INDEX IF NOT EXISTS idx_recruiter_contacts_recruiter_id ON recruiter_contacts(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_recruiter_contacts_talent_id ON recruiter_contacts(talent_id);
CREATE INDEX IF NOT EXISTS idx_visibility_blocks_talent_id ON recruiter_visibility_blocks(talent_id);
CREATE INDEX IF NOT EXISTS idx_work_stories_talent_id ON work_stories(talent_id);
CREATE INDEX IF NOT EXISTS idx_work_stories_status ON work_stories(status);
CREATE INDEX IF NOT EXISTS idx_assessment_sessions_talent_id ON assessment_sessions(talent_id);
CREATE INDEX IF NOT EXISTS idx_saved_searches_recruiter_id ON saved_searches(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_messages_contact_id ON messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_talent_id ON profile_views(talent_id);
