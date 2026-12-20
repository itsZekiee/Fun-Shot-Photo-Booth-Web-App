-- Fun Shot schema (PostgreSQL 13+). Idempotent: safe to run repeatedly on fresh or existing DBs.

CREATE TABLE IF NOT EXISTS music_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(120) NOT NULL,
  artist VARCHAR(120) NOT NULL,
  mood_tag VARCHAR(40) NOT NULL,
  duration_sec INT NOT NULL,
  audio_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS booth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_slug VARCHAR(16) UNIQUE NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT_P1_SHOOTING',
  p1_token_hash VARCHAR(128) NOT NULL,
  p1_email VARCHAR(255) NULL,
  p2_email VARCHAR(255) NULL,
  invite_sent_at TIMESTAMP NULL,
  frame_template_id VARCHAR(64) NOT NULL DEFAULT 'torn_paper_bw',
  custom_frame_url TEXT NULL,
  frame_bg_color VARCHAR(16) NOT NULL DEFAULT '#111111',
  filter_preset VARCHAR(40) NOT NULL DEFAULT 'bw_classic',
  custom_texts JSONB NOT NULL DEFAULT '{"header":"FUN SHOT","footer":"2026","fontFamily":"Playfair Display","fontSize":36,"textColor":"#1A1A1A","align":"center"}',
  show_date_stamp BOOLEAN NOT NULL DEFAULT TRUE,
  music_track_id UUID NULL REFERENCES music_tracks(id),
  music_start_sec NUMERIC(6,2) NOT NULL DEFAULT 0,
  music_duration_sec NUMERIC(6,2) NOT NULL DEFAULT 12,
  p1_completed_at TIMESTAMP NULL,
  p2_completed_at TIMESTAMP NULL,
  expires_at TIMESTAMP NOT NULL DEFAULT (NOW() + INTERVAL '48 hours'),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS booth_frames (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES booth_sessions(id) ON DELETE CASCADE,
  side VARCHAR(8) NOT NULL CHECK (side IN ('LEFT', 'RIGHT')),
  row_index INT NOT NULL CHECK (row_index BETWEEN 1 AND 4),
  image_url TEXT NOT NULL,
  captured_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, side, row_index)
);

CREATE TABLE IF NOT EXISTS session_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NULL REFERENCES booth_sessions(id) ON DELETE SET NULL,
  share_slug VARCHAR(16) NULL,
  frame_template_id VARCHAR(64) NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags JSONB NOT NULL DEFAULT '[]',
  comment TEXT NULL,
  display_name VARCHAR(80) NULL,
  consent_public_gallery BOOLEAN NOT NULL DEFAULT FALSE,
  thank_you_email_sent_at TIMESTAMP NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public_gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE NOT NULL REFERENCES booth_sessions(id) ON DELETE CASCADE,
  composite_image_url TEXT NOT NULL,
  frame_template_id VARCHAR(64) NOT NULL,
  display_name VARCHAR(80) NULL,
  featured_slot_index INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Additive idempotent migrations for pre-existing deployments
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS p1_email VARCHAR(255) NULL;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS p2_email VARCHAR(255) NULL;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS invite_sent_at TIMESTAMP NULL;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS custom_frame_url TEXT NULL;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS frame_bg_color VARCHAR(16) NOT NULL DEFAULT '#111111';
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS thank_you_email_sent_at TIMESTAMP NULL;
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP NULL;
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS share_slug VARCHAR(16) NULL;
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS frame_template_id VARCHAR(64) NULL;
ALTER TABLE session_feedback ALTER COLUMN session_id DROP NOT NULL;
ALTER TABLE session_feedback DROP CONSTRAINT IF EXISTS session_feedback_session_id_fkey;
ALTER TABLE session_feedback ADD CONSTRAINT session_feedback_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES booth_sessions(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS frame_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  overlay_image_url TEXT NOT NULL,
  thumbnail_url TEXT NULL,
  default_bg_color VARCHAR(16) NOT NULL DEFAULT '#111111',
  default_filter_preset VARCHAR(40) NOT NULL DEFAULT 'none',
  default_font_family VARCHAR(64) NOT NULL DEFAULT 'Playfair Display',
  default_font_size INT NOT NULL DEFAULT 36,
  default_text_color VARCHAR(16) NOT NULL DEFAULT '#1A1A1A',
  default_align VARCHAR(16) NOT NULL DEFAULT 'center',
  sort_order INT NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name VARCHAR(64) NOT NULL,
  session_id UUID NULL REFERENCES booth_sessions(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Additive idempotent migrations for analytics_events on pre-existing deployments
ALTER TABLE analytics_events ALTER COLUMN event_name TYPE VARCHAR(64);
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS session_id UUID NULL REFERENCES booth_sessions(id) ON DELETE SET NULL;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_booth_sessions_expires_at ON booth_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_gallery_created_at ON public_gallery_items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_frame_templates_active_sort ON frame_templates (is_active, sort_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created ON analytics_events (event_name, created_at DESC);

-- Business accounts (instant self-serve, magic-link auth) & In-Person Kiosk mode
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  owner_email VARCHAR(255) UNIQUE NOT NULL,
  business_type VARCHAR(40) NOT NULL DEFAULT 'cafe',
  website_url TEXT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  logo_url TEXT NULL,
  default_frame_template_id VARCHAR(64) NOT NULL DEFAULT 'torn_paper_bw',
  default_filter_preset VARCHAR(40) NOT NULL DEFAULT 'natural',
  default_header_text VARCHAR(80) NOT NULL DEFAULT 'FUN SHOT',
  default_footer_text VARCHAR(80) NOT NULL DEFAULT '',
  default_font_family VARCHAR(64) NOT NULL DEFAULT 'Playfair Display',
  printer_width_mm INT NOT NULL DEFAULT 58 CHECK (printer_width_mm IN (58, 80)),
  dither_mode VARCHAR(24) NOT NULL DEFAULT 'atkinson' CHECK (dither_mode IN ('atkinson', 'floyd_steinberg', 'threshold')),
  thermal_contrast NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  show_qr_on_receipt BOOLEAN NOT NULL DEFAULT TRUE,
  auto_reset_sec INT NOT NULL DEFAULT 30 CHECK (auto_reset_sec BETWEEN 10 AND 120),
  kiosk_capture_mode VARCHAR(16) NOT NULL DEFAULT 'duo_2x4' CHECK (kiosk_capture_mode IN ('solo_4', 'duo_2x4')),
  email_verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  token_hash VARCHAR(128) UNIQUE NOT NULL,
  purpose VARCHAR(16) NOT NULL CHECK (purpose IN ('MAGIC_LINK', 'SESSION')),
  expires_at TIMESTAMP NOT NULL,
  consumed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE businesses ADD COLUMN IF NOT EXISTS default_font_family VARCHAR(64) NOT NULL DEFAULT 'Playfair Display';
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS password_hash TEXT NULL;
ALTER TABLE frame_templates ADD COLUMN IF NOT EXISTS business_id UUID NULL REFERENCES businesses(id) ON DELETE CASCADE;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS business_id UUID NULL REFERENCES businesses(id) ON DELETE SET NULL;
ALTER TABLE booth_sessions ADD COLUMN IF NOT EXISTS mode VARCHAR(24) NOT NULL DEFAULT 'REMOTE_DUO';

CREATE INDEX IF NOT EXISTS idx_businesses_status ON businesses (status);
CREATE INDEX IF NOT EXISTS idx_business_auth_tokens_expires ON business_auth_tokens (expires_at);
CREATE INDEX IF NOT EXISTS idx_business_auth_tokens_business ON business_auth_tokens (business_id);
CREATE INDEX IF NOT EXISTS idx_frame_templates_business ON frame_templates (business_id, is_active, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_booth_sessions_business_created ON booth_sessions (business_id, created_at DESC);
