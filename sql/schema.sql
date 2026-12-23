-- AI Petition & Citizen Grievance Triage Engine - PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  phone VARCHAR(30),
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('citizen', 'officer', 'admin')),
  department_code VARCHAR(50),
  preferred_language VARCHAR(30) DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  code VARCHAR(50) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  sla_hours INTEGER NOT NULL DEFAULT 48,
  head_officer_name VARCHAR(150),
  contact_email VARCHAR(180)
);

CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  department_code VARCHAR(50) REFERENCES departments(code),
  location_text VARCHAR(255) NOT NULL,
  ward VARCHAR(80),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  complaint_count INTEGER NOT NULL DEFAULT 1,
  severity_score INTEGER NOT NULL DEFAULT 50,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS petitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id VARCHAR(40) UNIQUE NOT NULL,
  citizen_id UUID REFERENCES users(id) ON DELETE SET NULL,
  citizen_name VARCHAR(150) NOT NULL,
  citizen_phone VARCHAR(30),
  title VARCHAR(255) NOT NULL,
  original_text TEXT NOT NULL,
  translated_text TEXT,
  detected_language VARCHAR(40) NOT NULL DEFAULT 'English',
  input_mode VARCHAR(30) NOT NULL DEFAULT 'text' CHECK (input_mode IN ('text', 'voice', 'pdf', 'word', 'image')),
  attachment_meta JSONB DEFAULT '{}'::jsonb,
  extracted_entities JSONB DEFAULT '{}'::jsonb,
  location_text VARCHAR(255) NOT NULL,
  ward VARCHAR(80) NOT NULL DEFAULT 'Ward 1 - Central',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 13.0827,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 80.2707,
  predicted_category VARCHAR(120) NOT NULL,
  department_code VARCHAR(50) REFERENCES departments(code),
  assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  urgency_level VARCHAR(20) NOT NULL CHECK (urgency_level IN ('Low', 'Medium', 'High', 'Critical')),
  priority_score INTEGER NOT NULL DEFAULT 50,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  impact_factors JSONB DEFAULT '{}'::jsonb,
  duplicate_of_id UUID REFERENCES petitions(id) ON DELETE SET NULL,
  incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  similarity_score DOUBLE PRECISION DEFAULT 0,
  image_screening JSONB DEFAULT '{}'::jsonb,
  ai_action_plan JSONB DEFAULT '[]'::jsonb,
  historical_recommendations JSONB DEFAULT '[]'::jsonb,
  estimated_resolution_hours INTEGER DEFAULT 48,
  delay_risk VARCHAR(20) DEFAULT 'Low' CHECK (delay_risk IN ('Low', 'Medium', 'High')),
  status VARCHAR(30) NOT NULL DEFAULT 'Submitted' CHECK (
    status IN ('Submitted', 'AI Triaged', 'Routed', 'Under Review', 'In Progress', 'Resolved', 'Confirmed Closed', 'Reopened')
  ),
  clarification_qa JSONB DEFAULT '[]'::jsonb,
  resolution_notes TEXT,
  citizen_confirmed BOOLEAN,
  reopened_count INTEGER NOT NULL DEFAULT 0,
  satisfaction_rating INTEGER CHECK (satisfaction_rating BETWEEN 1 AND 5),
  satisfaction_feedback TEXT,
  qr_code_data_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS petition_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_name VARCHAR(150) NOT NULL,
  actor_role VARCHAR(30) NOT NULL,
  action VARCHAR(120) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  petition_id UUID REFERENCES petitions(id) ON DELETE CASCADE,
  reference_id VARCHAR(40),
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS officer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
  officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  predicted_dept VARCHAR(50),
  corrected_dept VARCHAR(50),
  predicted_urgency VARCHAR(20),
  corrected_urgency VARCHAR(20),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_petitions_ref ON petitions(reference_id);
CREATE INDEX IF NOT EXISTS idx_petitions_dept ON petitions(department_code);
CREATE INDEX IF NOT EXISTS idx_petitions_status ON petitions(status);
CREATE INDEX IF NOT EXISTS idx_petitions_urgency ON petitions(urgency_level);
CREATE INDEX IF NOT EXISTS idx_petitions_citizen ON petitions(citizen_id);
CREATE INDEX IF NOT EXISTS idx_petitions_incident ON petitions(incident_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
