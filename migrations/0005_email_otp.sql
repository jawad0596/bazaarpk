-- Migration: 0005_email_otp.sql
-- Add OTP codes table for email verification

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'email_verify',
  expires_at DATETIME NOT NULL,
  used INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
CREATE INDEX IF NOT EXISTS idx_otp_expires ON otp_codes(expires_at);

-- Ensure email_verified and is_active columns exist (may already be there from earlier migrations)
-- These are safe no-ops if the columns already exist in SQLite
-- We handle this at the app level instead of ALTER TABLE to avoid errors
