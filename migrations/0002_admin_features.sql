-- Migration: 0002_admin_features.sql
-- Add photo approval workflow and admin controls

-- Add photo_status to listings (pending_review, approved, rejected)
ALTER TABLE listings ADD COLUMN photo_status TEXT DEFAULT 'approved';
ALTER TABLE listings ADD COLUMN admin_note TEXT DEFAULT NULL;
ALTER TABLE listings ADD COLUMN rejection_reason TEXT DEFAULT NULL;

-- Add is_admin flag to users
ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0;

-- Add site_settings table for editable content
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Default site settings (editable from admin dashboard)
INSERT OR IGNORE INTO site_settings (key, value, label) VALUES
  ('hero_title', 'Pakistan''s Smartest Marketplace', 'Hero Section Title'),
  ('hero_subtitle', 'Buy, sell and discover amazing deals near you. Verified sellers, AI-powered search, and 100% buyer protection – all in one place.', 'Hero Section Subtitle'),
  ('hero_badge', 'Pakistan''s Newest Trusted Marketplace', 'Hero Badge Text'),
  ('about_mission', 'BazaarPK was built to solve a simple problem: buying and selling secondhand goods in Pakistan was unsafe, inconvenient, and full of fraud. We set out to change that.', 'About Page Mission Text'),
  ('contact_email', 'hello@bazaarpk.com', 'Contact Email Address'),
  ('support_email', 'support@bazaarpk.com', 'Support Email Address'),
  ('footer_tagline', 'Pakistan''s safest and most trusted online marketplace. Buy, sell and discover amazing deals near you.', 'Footer Tagline'),
  ('cta_title', 'Start Selling Today', 'CTA Section Title'),
  ('cta_subtitle', 'BazaarPK just launched. Be among the first sellers and get maximum visibility before the crowd arrives.', 'CTA Section Subtitle'),
  ('free_ads_per_month', '4', 'Free Ads Per Category Per Month'),
  ('listing_expiry_days', '30', 'Listing Expiry Days');

-- Set existing listing photos to approved by default (they were already live)
UPDATE listings SET photo_status = 'approved' WHERE photo_status IS NULL;

-- Mark first user as admin (Jawad Ali - the site owner)
UPDATE users SET is_admin = 1 WHERE id = 1;
