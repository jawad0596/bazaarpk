-- Migration: 0003_security_2fa.sql
-- Add TOTP 2FA support and login audit logging

-- Add 2FA columns to users table
ALTER TABLE users ADD COLUMN totp_secret TEXT DEFAULT NULL;
ALTER TABLE users ADD COLUMN totp_enabled INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN totp_verified_at DATETIME DEFAULT NULL;

-- Add login audit log table (track all login attempts)
CREATE TABLE IF NOT EXISTS login_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  email TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  action TEXT NOT NULL,  -- 'login_success', 'login_failed', 'login_blocked', '2fa_success', '2fa_failed', 'logout'
  detail TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Add session metadata (track device info)
ALTER TABLE sessions ADD COLUMN ip_address TEXT DEFAULT NULL;
ALTER TABLE sessions ADD COLUMN user_agent TEXT DEFAULT NULL;
ALTER TABLE sessions ADD COLUMN last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP;

-- Index for audit log queries
CREATE INDEX IF NOT EXISTS idx_login_audit_user ON login_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_login_audit_ip ON login_audit(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_audit_created ON login_audit(created_at);
