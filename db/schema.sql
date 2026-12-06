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
  session_id UUID NOT NULL REFERENCES booth_sessions(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags JSONB NOT NULL DEFAULT '[]',
  comment TEXT NULL,
  display_name VARCHAR(80) NULL,
  consent_public_gallery BOOLEAN NOT NULL DEFAULT FALSE,
  thank_you_email_sent_at TIMESTAMP NULL,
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

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name VARCHAR(48) NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booth_sessions_expires_at ON booth_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_gallery_created_at ON public_gallery_items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_name ON analytics_events (event_name, created_at DESC);
