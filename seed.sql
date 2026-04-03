-- Seed data for BazaarPK
INSERT OR IGNORE INTO users (id, name, email, phone, password_hash, city, cnic_verified, rating, total_reviews, total_ads) VALUES
  (1, 'Jawad Ali', 'jawad@example.com', '+923001234567', 'hashed_password_1', 'Lahore', 0, 4.5, 12, 1),
  (2, 'Sara Khan', 'sara@example.com', '+923121234567', 'hashed_password_2', 'Karachi', 1, 4.8, 25, 3),
  (3, 'Ahmed Raza', 'ahmed@example.com', '+923331234567', 'hashed_password_3', 'Islamabad', 1, 4.2, 8, 2);

INSERT OR IGNORE INTO listings (id, user_id, title, description, price, price_negotiable, category, condition, city, area, photos, status, featured, views, saves, expires_at) VALUES
  (1, 1, 'Samsung Galaxy S24 Ultra 256GB – Mint Condition', 'Purchased 3 months ago from Samsung Store. All original accessories included. No scratches, screen protector applied from day 1.', 280000, 1, 'Mobiles', 'used', 'Lahore', 'Gulberg III', '[]', 'active', 0, 42, 5, datetime('now', '+30 days')),
  (2, 2, 'Honda City 2022 – Low Mileage', 'Single owner, full service history, original paint. Only 18,000 km driven. Ready for immediate transfer.', 4200000, 1, 'Cars', 'used', 'Karachi', 'DHA Phase 6', '[]', 'active', 1, 128, 22, datetime('now', '+30 days')),
  (3, 3, '2 BHK Apartment for Rent – F-10 Islamabad', 'Spacious 2 bedroom apartment on 3rd floor. Elevator, 24hr security, gated community. Available from May 1st.', 55000, 0, 'Property', 'new', 'Islamabad', 'F-10/3', '[]', 'active', 0, 67, 11, datetime('now', '+30 days')),
  (4, 2, 'MacBook Pro M3 14-inch – Like New', 'Used for 2 months only. 16GB RAM, 512GB SSD. Original box and charger included. No issues.', 420000, 1, 'Electronics', 'used', 'Karachi', 'Clifton', '[]', 'active', 1, 95, 18, datetime('now', '+30 days')),
  (5, 1, 'Sofa Set 7-Seater – Good Condition', 'L-shaped corner sofa in dark grey. Minor wear on armrests. Great for a large living room.', 35000, 1, 'Furniture', 'used', 'Lahore', 'Johar Town', '[]', 'active', 0, 31, 4, datetime('now', '+30 days')),
  (6, 3, 'HP Laptop i7 12th Gen – Office Use', '15.6 inch display, 8GB RAM, 512GB SSD. Fully working, minor scratches on lid. Charger included.', 95000, 1, 'Electronics', 'used', 'Islamabad', 'G-9', '[]', 'active', 0, 54, 9, datetime('now', '+30 days'));
