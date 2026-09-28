-- Add approved_at and repost_count to listings
ALTER TABLE listings ADD COLUMN approved_at TEXT;
ALTER TABLE listings ADD COLUMN repost_count INTEGER DEFAULT 0;
ALTER TABLE listings ADD COLUMN active_days INTEGER DEFAULT 30;
