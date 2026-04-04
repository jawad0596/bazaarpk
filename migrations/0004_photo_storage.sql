-- Dedicated photo storage table (base64 data stored in D1)
CREATE TABLE IF NOT EXISTS listing_photos (
  id TEXT PRIMARY KEY,           -- UUID
  listing_id INTEGER,            -- NULL until listing is created (pre-upload)
  upload_token TEXT,             -- temp token linking photo to session before listing exists
  mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
  data TEXT NOT NULL,            -- base64-encoded image data
  size_bytes INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_listing_photos_listing ON listing_photos(listing_id);
CREATE INDEX IF NOT EXISTS idx_listing_photos_token ON listing_photos(upload_token);
