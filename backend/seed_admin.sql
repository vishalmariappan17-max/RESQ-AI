-- ADMIN USER SEED SCRIPT
-- Run this after setting up the main schema
-- 
-- Test Admin Credentials:
-- Email: admin@resq.ai
-- Password: password

USE resq_ai;

-- Create admin user in users table
INSERT INTO users (role, email, password_hash, status, created_at, last_login_at) 
VALUES ('ADMIN', 'admin@resq.ai', '$2y$10$EixZaYVK1fsbw1ZfbX3OzeIKZzQvci3r.6sLnL5.5VYCUIv0LEaZe', 'ACTIVE', NOW(), NULL);

-- Get the last inserted ID and create admin profile
-- The user ID should be 1 if this is the first user in a fresh database
-- Adjust the user_id (1) if needed
INSERT INTO admins (user_id, full_name, phone, created_at, last_login_at) 
VALUES (1, 'System Administrator', '+1-800-ADMIN-1', NOW(), NULL);

-- Verify the admin was created
SELECT u.id, u.email, u.role, u.status, a.full_name 
FROM users u 
LEFT JOIN admins a ON a.user_id = u.id 
WHERE u.role = 'ADMIN';
