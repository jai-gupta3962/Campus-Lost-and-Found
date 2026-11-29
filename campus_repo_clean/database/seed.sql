-- ============================================================================
-- CAMPUS LOST & FOUND - SAMPLE SEED DATA
-- Student: Jai Gupta | Enrollment: S24CSEU0683
-- Academic Review Demonstration Data
-- ============================================================================

-- Clear existing data if needed
TRUNCATE TABLE reports, claims, items, users RESTART IDENTITY CASCADE;

-- 1. Insert Initial Users (password is 'Password123' hashed with bcrypt)
INSERT INTO users (name, email, password_hash, role) VALUES
('Jai Gupta', 'jai.gupta@campus.edu', '$2a$10$qQPSGzj3Grs6fupr4r0Ed.wW8LZlOSaWitZF5E6rOvAD8UwDYjEm6', 'STUDENT'),
('Priya Sharma', 'priya.sharma@campus.edu', '$2a$10$qQPSGzj3Grs6fupr4r0Ed.wW8LZlOSaWitZF5E6rOvAD8UwDYjEm6', 'STUDENT'),
('Campus Proctor Admin', 'admin@campus.edu', '$2a$10$qQPSGzj3Grs6fupr4r0Ed.wW8LZlOSaWitZF5E6rOvAD8UwDYjEm6', 'ADMIN'),
('Arjun Mehta', 'arjun.mehta@campus.edu', '$2a$10$qQPSGzj3Grs6fupr4r0Ed.wW8LZlOSaWitZF5E6rOvAD8UwDYjEm6', 'STUDENT');

-- 2. Insert Lost & Found Items
INSERT INTO items (user_id, title, description, category, location, type, status, event_date) VALUES
(1, 'Blue Nike Backpack', 'Navy blue backpack containing two spiral notebooks, a black pencil pouch, and a water bottle. Left near the quiet reading room tables.', 'Bags', 'Central Library 2nd Floor', 'LOST', 'LOST', CURRENT_DATE - INTERVAL '1 day'),
(2, 'Casio fx-991EX Calculator', 'Scientific calculator with white sliding protective cover, found under bench row 3 after the Engineering Maths lecture.', 'Electronics', 'Block B Room 204', 'FOUND', 'FOUND', CURRENT_DATE - INTERVAL '2 days'),
(1, 'Campus ID Card - S24CSEU0683', 'Student ID card inside a transparent lanyard holder with a dark blue university strap.', 'Cards & IDs', 'Cafeteria Main Hall', 'LOST', 'CLAIMED', CURRENT_DATE - INTERVAL '3 days'),
(2, 'Apple AirPods Pro (2nd Gen)', 'White MagSafe charging case with a small scratch near the hinge and a faint sticker mark on the back.', 'Electronics', 'Sports Complex Gym', 'FOUND', 'RETURNED', CURRENT_DATE - INTERVAL '5 days'),
(4, 'MacBook Air 67W USB-C Charger', 'Original Apple white power brick with braided USB-C cable wrapped around it. Left at the charging station.', 'Electronics', 'Innovation Lab 1st Floor', 'FOUND', 'FOUND', CURRENT_DATE - INTERVAL '1 day'),
(1, 'Data Structures & Algorithms Textbook', 'Hardcover Cormen CLRS 4th Edition with yellow sticky tabs on Chapters 4 and 12. Name written inside cover.', 'Books', 'Lecture Hall Complex LH-2', 'LOST', 'LOST', CURRENT_DATE - INTERVAL '2 days'),
(4, 'Brown Leather Bi-Fold Wallet', 'Slim brown leather wallet containing metro card and library slip. No cash inside; turned in at security desk.', 'Keys & Wallets', 'Main Gate Security Desk', 'FOUND', 'FOUND', CURRENT_DATE),
(2, 'Silver Keychain with Hostel Fob', 'Set of three brass keys with a round blue RFID hostel fob and a mini carabiner clip.', 'Keys & Wallets', 'Hostel Block C Courtyard', 'LOST', 'FOUND', CURRENT_DATE - INTERVAL '1 day'),
(4, 'Matte Black Hydro Flask (750ml)', 'Insulated steel bottle with a geometric mountain sticker near the base. Found near the basketball court bleachers.', 'Accessories', 'Sports Complex Bleachers', 'FOUND', 'FOUND', CURRENT_DATE - INTERVAL '3 days'),
(2, 'Prescription Tortoiseshell Eyeglasses', 'Light brown tortoiseshell frames inside a grey hard-shell case. Found near the auditorium front rows.', 'Accessories', 'Main Auditorium', 'FOUND', 'CLAIMED', CURRENT_DATE - INTERVAL '4 days');

-- 3. Insert Claims
INSERT INTO claims (item_id, user_id, message, status) VALUES
(2, 1, 'This is my calculator, it has my initials JG scratched lightly inside the battery lid and a white sticker on the back.', 'PENDING'),
(3, 1, 'My ID card verified with student affairs desk; enrollment S24CSEU0683 matches my student portal.', 'APPROVED'),
(5, 1, 'My charger has a tiny green tape band near the USB-C connector end.', 'PENDING'),
(10, 4, 'My prescription glasses case has an optician card from VisionPlus inside.', 'APPROVED'),
(7, 1, 'The metro card inside ends in 4821 and has a library slip from last Tuesday.', 'REJECTED');

-- 4. Insert Reports (Moderation)
INSERT INTO reports (item_id, user_id, reason, status) VALUES
(1, 2, 'Duplicate post of the same backpack reported earlier near the library entrance.', 'OPEN'),
(6, 4, 'Location might be Lecture Hall LH-3 instead of LH-2 based on the Tuesday class schedule.', 'RESOLVED');
